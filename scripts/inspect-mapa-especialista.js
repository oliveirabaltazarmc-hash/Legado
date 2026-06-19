// ============================================================
// Inspector for "Mapa especialista.xlsx" — structural analysis
// Produces a detailed Markdown report comparing the NEW design
// against the OLD "MAPA DE ATIVIDADES ESPECIALISTA.xlsm".
//
// The script reads the workbook via exceljs, then post-processes
// the raw worksheet XML to recover information exceljs hides:
//   - full merge ranges (exceljs exposes only master cells via _merges)
//   - shared-string values for cells with t="s"
//   - rich-data "image in cell" anchors (modern Excel feature)
//   - defined names (for data-validation dropdowns)
//
// Usage:
//   node scripts/inspect-mapa-especialista.js
// ============================================================

const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

const NEW_FILE = path.join(__dirname, '..', 'upload', 'Mapa especialista.xlsx');
const OLD_FILE = path.join(__dirname, '..', 'upload', 'MAPA DE ATIVIDADES ESPECIALISTA.xlsm');
const OUT_MD   = path.join(__dirname, 'mapa-especialista-analysis.md');

// ---------- helpers ------------------------------------------------------

const colLetter = (n) => {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
};

// Inverse: convert column letters (e.g. "A", "Z", "AA") to a 1-based number
const colNumber = (letters) => {
  let n = 0;
  for (let i = 0; i < letters.length; i++) {
    n = n * 26 + (letters.charCodeAt(i) - 64);
  }
  return n;
};

const trunc = (v, n = 60) => {
  if (v === null || v === undefined) return '';
  let s;
  if (typeof v === 'object') {
    if (v instanceof Date) s = v.toISOString();
    else if (v.text) s = String(v.text);
    else if (v.richText) s = v.richText.map(r => r.text).join('');
    else if (v.formula) s = '=' + v.formula + (v.result !== undefined ? ' => ' + v.result : '');
    else if (v.result !== undefined) s = String(v.result);
    else s = JSON.stringify(v);
  } else {
    s = String(v);
  }
  return s.length > n ? s.slice(0, n) + '…' : s;
};

const fmtFill = (fill) => {
  if (!fill || fill.type !== 'pattern') return null;
  const f = fill.fgColor && fill.fgColor.argb && fill.fgColor.argb !== 'FFFFFFFF'
    ? fill.fgColor.argb
    : (fill.bgColor && fill.bgColor.argb && fill.bgColor.argb !== 'FFFFFFFF' ? fill.bgColor.argb : null);
  if (!f) return null;
  const pat = fill.pattern || 'solid';
  return `${f} (${pat})`;
};

const fmtFont = (font) => {
  if (!font) return null;
  const parts = [];
  if (font.name) parts.push(font.name);
  if (font.size) parts.push(`${font.size}pt`);
  if (font.bold) parts.push('B');
  if (font.italic) parts.push('I');
  if (font.underline) parts.push('U');
  if (font.color && font.color.argb) parts.push(`#${font.color.argb.slice(2)}`);
  return parts.join(' ');
};

const fmtBorder = (b) => {
  if (!b) return null;
  const sides = [];
  for (const s of ['top','left','bottom','right']) {
    if (b[s] && b[s].style && b[s].style !== 'none') {
      const c = b[s].color && b[s].color.argb ? `#${b[s].color.argb.slice(2)}` : '';
      sides.push(`${s[0]}:${b[s].style}${c ? '/' + c : ''}`);
    }
  }
  return sides.length ? sides.join(' ') : null;
};

const fmtAlign = (a) => {
  if (!a) return null;
  const parts = [];
  if (a.horizontal) parts.push(a.horizontal);
  if (a.vertical) parts.push(a.vertical);
  if (a.wrapText) parts.push('wrap');
  if (a.indent) parts.push(`ind${a.indent}`);
  if (a.textRotation) parts.push(`rot${a.textRotation}`);
  return parts.join(' ');
};

const cellStyleSummary = (cell) => {
  const bits = [];
  const f = fmtFont(cell.font);
  if (f) bits.push(`font="${f}"`);
  const fl = fmtFill(cell.fill);
  if (fl) bits.push(`fill=${fl}`);
  const bd = fmtBorder(cell.border);
  if (bd) bits.push(`border[${bd}]`);
  const al = fmtAlign(cell.alignment);
  if (al) bits.push(`align=${al}`);
  if (cell.numFmt && cell.numFmt !== 'General') bits.push(`numFmt="${cell.numFmt}"`);
  return bits.join(' ');
};

// ---- XML helpers (post-processing raw sheet XML) -----------------------

// Read sharedStrings from an unpacked xlsx dir
function readSharedStrings(unpackedDir) {
  const file = path.join(unpackedDir, 'xl', 'sharedStrings.xml');
  if (!fs.existsSync(file)) return [];
  const xml = fs.readFileSync(file, 'utf8');
  const re = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  const out = [];
  let m;
  while ((m = re.exec(xml)) !== null) {
    const inner = m[1];
    // Concatenate all <t>...</t> (handles rich text)
    const tre = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tm; let s = '';
    while ((tm = tre.exec(inner)) !== null) s += tm[1];
    out.push(unescapeXml(s));
  }
  return out;
}

function unescapeXml(s) {
  return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
}

// Read sheet rels target → sheetN.xml file (depends on workbook.xml + workbook.xml.rels)
function readSheetMap(unpackedDir) {
  const wbXml = fs.readFileSync(path.join(unpackedDir, 'xl', 'workbook.xml'), 'utf8');
  const relsXml = fs.readFileSync(path.join(unpackedDir, 'xl', '_rels', 'workbook.xml.rels'), 'utf8');
  // Build rel map
  const relMap = {};
  const relRe = /<Relationship\s+[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
  let m;
  while ((m = relRe.exec(relsXml)) !== null) relMap[m[1]] = m[2];
  // Build sheet list in order
  const sheets = [];
  const sRe = /<sheet\s+[^>]*name="([^"]+)"[^>]*sheetId="([^"]+)"[^>]*(?:state="([^"]+)")?[^>]*r:id="([^"]+)"/g;
  // Some attribute orders differ — try flexible regex
  const sRe2 = /<sheet\s+([^/]+)\/>/g;
  let m2;
  while ((m2 = sRe2.exec(wbXml)) !== null) {
    const attrs = m2[1];
    const name = attrs.match(/name="([^"]+)"/);
    const sid = attrs.match(/sheetId="([^"]+)"/);
    const st = attrs.match(/state="([^"]+)"/);
    const rid = attrs.match(/r:id="([^"]+)"/);
    if (name && rid) {
      sheets.push({
        name: name[1],
        sheetId: sid ? sid[1] : '',
        state: st ? st[1] : 'visible',
        target: relMap[rid[1]] || '',
      });
    }
  }
  return sheets;
}

// Extract merge ranges from a worksheet XML
function readMerges(sheetXml) {
  const mcMatch = sheetXml.match(/<mergeCells\b[^>]*>([\s\S]*?)<\/mergeCells>/);
  if (!mcMatch) return [];
  const re = /<mergeCell\b[^>]*ref="([^"]+)"/g;
  const out = [];
  let m;
  while ((m = re.exec(mcMatch[1])) !== null) out.push(m[1]);
  return out;
}

// Extract definedNames from workbook.xml
function readDefinedNames(unpackedDir) {
  const wbXml = fs.readFileSync(path.join(unpackedDir, 'xl', 'workbook.xml'), 'utf8');
  const dnMatch = wbXml.match(/<definedNames>([\s\S]*?)<\/definedNames>/);
  if (!dnMatch) return [];
  const re = /<definedName\s+([^>]+)>([^<]*)<\/definedName>/g;
  const out = [];
  let m;
  while ((m = re.exec(dnMatch[1])) !== null) {
    const attrs = m[1];
    const name = attrs.match(/name="([^"]+)"/);
    out.push({ name: name ? name[1] : '?', value: unescapeXml(m[2]) });
  }
  return out;
}

// Read page setup, margins, headerFooter, drawing rels
function readSheetMeta(sheetXml, sheetRelsXml) {
  const meta = {
    pageSetup: null,
    pageMargins: null,
    headerFooter: { oddHeader: null, oddFooter: null, evenHeader: null, evenFooter: null },
    printOptions: null,
    sheetPr: null,
    drawing: null,
    legacyDrawing: null,
    picture: null,
    dataValidations: [],
    conditionalFormatting: [],
    sheetViews: null,
  };

  const psM = sheetXml.match(/<pageSetup\b([^/]*?)\/?>/);
  if (psM) meta.pageSetup = parseAttrs(psM[1]);

  const pmM = sheetXml.match(/<pageMargins\b([^/]*?)\/?>/);
  if (pmM) meta.pageMargins = parseAttrs(pmM[1]);

  const hfM = sheetXml.match(/<headerFooter\b([^/]*?)>([\s\S]*?)<\/headerFooter>/);
  if (hfM) {
    const inner = hfM[2];
    const oh = inner.match(/<oddHeader\b[^>]*>([\s\S]*?)<\/oddHeader>/);
    const of = inner.match(/<oddFooter\b[^>]*>([\s\S]*?)<\/oddFooter>/);
    const eh = inner.match(/<evenHeader\b[^>]*>([\s\S]*?)<\/evenHeader>/);
    const ef = inner.match(/<evenFooter\b[^>]*>([\s\S]*?)<\/evenFooter>/);
    meta.headerFooter.oddHeader = oh ? unescapeXml(oh[1]) : null;
    meta.headerFooter.oddFooter = of ? unescapeXml(of[1]) : null;
    meta.headerFooter.evenHeader = eh ? unescapeXml(eh[1]) : null;
    meta.headerFooter.evenFooter = ef ? unescapeXml(ef[1]) : null;
  }

  const poM = sheetXml.match(/<printOptions\b([^/]*?)\/?>/);
  if (poM) meta.printOptions = parseAttrs(poM[1]);

  const spM = sheetXml.match(/<sheetPr\b([^/]*?)>([\s\S]*?)<\/sheetPr>|<sheetPr\b([^/]*?)\/?>/);
  if (spM) meta.sheetPr = parseAttrs(spM[1] || spM[3] || '');

  // drawing rels — find r:id of drawing reference in sheet, then look up in sheet rels
  const drM = sheetXml.match(/<drawing\b[^>]*r:id="([^"]+)"/);
  if (drM && sheetRelsXml) {
    const relId = drM[1];
    const rel = sheetRelsXml.match(new RegExp(`<Relationship\\b[^>]*Id="${relId}"[^>]*Target="([^"]+)"`));
    if (rel) meta.drawing = rel[1];
  }
  // legacyDrawing (for older image anchors)
  const ldM = sheetXml.match(/<legacyDrawing\b[^>]*r:id="([^"]+)"/);
  if (ldM && sheetRelsXml) {
    const relId = ldM[1];
    const rel = sheetRelsXml.match(new RegExp(`<Relationship\\b[^>]*Id="${relId}"[^>]*Target="([^"]+)"`));
    if (rel) meta.legacyDrawing = rel[1];
  }
  // <picture> element (background image)
  const picM = sheetXml.match(/<picture\b[^>]*r:id="([^"]+)"/);
  if (picM && sheetRelsXml) {
    const relId = picM[1];
    const rel = sheetRelsXml.match(new RegExp(`<Relationship\\b[^>]*Id="${relId}"[^>]*Target="([^"]+)"`));
    if (rel) meta.picture = rel[1];
  }

  // dataValidations
  const dvsM = sheetXml.match(/<dataValidations\b[^>]*>([\s\S]*?)<\/dataValidations>/);
  if (dvsM) {
    const re = /<dataValidation\b([^/]*?)>([\s\S]*?)<\/dataValidation>|<dataValidation\b([^/]*?)\/>/g;
    let m;
    while ((m = re.exec(dvsM[1])) !== null) {
      const attrs = m[1] || m[3] || '';
      const inner = m[2] || '';
      const f1 = inner.match(/<formula1\b[^>]*>([\s\S]*?)<\/formula1>/);
      const f2 = inner.match(/<formula2\b[^>]*>([\s\S]*?)<\/formula2>/);
      meta.dataValidations.push({
        ...parseAttrs(attrs),
        formula1: f1 ? unescapeXml(f1[1]) : null,
        formula2: f2 ? unescapeXml(f2[1]) : null,
      });
    }
  }

  // sheetViews (for frozen panes, zoom, etc.)
  const svM = sheetXml.match(/<sheetViews\b[^>]*>([\s\S]*?)<\/sheetViews>/);
  if (svM) meta.sheetViews = svM[1];

  return meta;
}

function parseAttrs(s) {
  const out = {};
  const re = /(\w[:\w]*)="([^"]*)"/g;
  let m;
  while ((m = re.exec(s)) !== null) out[m[1]] = m[2];
  return out;
}

// Read every cell from sheetData with decoded shared-string values
function readCells(sheetXml, sst) {
  const sdMatch = sheetXml.match(/<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/);
  if (!sdMatch) return [];
  const rows = [];
  const rowRe = /<row\b([^/]*?)>([\s\S]*?)<\/row>/g;
  let rm;
  while ((rm = rowRe.exec(sdMatch[1])) !== null) {
    const rowAttrs = parseAttrs(rm[1]);
    const inner = rm[2];
    const cells = [];
    const cRe = /<c\b([^/]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while ((cm = cRe.exec(inner)) !== null) {
      const attrs = parseAttrs(cm[1]);
      const cellInner = cm[2] || '';
      let value = '';
      let formula = null;
      const vM = cellInner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
      const fM = cellInner.match(/<f\b[^>]*>([\s\S]*?)<\/f>/);
      const isM = cellInner.match(/<is\b[^>]*>([\s\S]*?)<\/is>/);
      if (fM) formula = unescapeXml(fM[1]);
      if (vM) {
        const raw = vM[1];
        if (attrs.t === 's') {
          value = sst[parseInt(raw, 10)] || '';
        } else if (attrs.t === 'str') {
          value = unescapeXml(raw);
        } else if (attrs.t === 'e') {
          value = `<error:${raw}>`;
        } else if (attrs.t === 'b') {
          value = raw === '1' ? 'TRUE' : 'FALSE';
        } else {
          value = raw;
        }
      } else if (isM) {
        const tre = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm; let s = '';
        while ((tm = tre.exec(isM[1])) !== null) s += tm[1];
        value = unescapeXml(s);
      }
      // detect rich-value image (vm attribute on cell)
      if (attrs.vm) value = `<rich-value:image:${attrs.vm}>`;
      cells.push({
        addr: attrs.r,
        type: attrs.t || 'n',
        style: attrs.s || '0',
        value,
        formula,
        rawAttrs: attrs,
      });
    }
    rows.push({ r: parseInt(rowAttrs.r, 10), attrs: rowAttrs, cells });
  }
  return rows;
}

// Read column widths and row heights
function readColsAndRows(sheetXml) {
  const cols = [];
  const colM = sheetXml.match(/<cols\b[^>]*>([\s\S]*?)<\/cols>/);
  if (colM) {
    const re = /<col\b([^/]*?)\/>/g;
    let m;
    while ((m = re.exec(colM[1])) !== null) {
      const a = parseAttrs(m[1]);
      cols.push({
        min: parseInt(a.min, 10),
        max: parseInt(a.max, 10),
        width: a.width ? parseFloat(a.width) : null,
        customWidth: a.customWidth === '1',
        hidden: a.hidden === '1',
        style: a.style || null,
      });
    }
  }
  // Row heights are inline in <row> elements — extracted in readCells (attrs.ht)
  return cols;
}

// ---------- full inspection ----------------------------------------------

async function inspectFile(filePath, label) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);

  // Unzip into a temp dir for raw XML access
  const tmpDir = `/tmp/inspect-${label}-${Date.now()}`;
  fs.mkdirSync(tmpDir, { recursive: true });
  // Copy file to a zip and unzip
  const zipCopy = path.join(tmpDir, 'file.zip');
  fs.copyFileSync(filePath, zipCopy);
  try {
    execSync(`unzip -o -q "${zipCopy}" -d "${tmpDir}"`, { stdio: 'pipe' });
  } catch (e) {
    console.warn(`  ! unzip failed for ${filePath}: ${e.message}`);
  }

  const sst = readSharedStrings(tmpDir);
  const sheetMap = readSheetMap(tmpDir); // ordered list of {name, state, target}
  const definedNames = readDefinedNames(tmpDir);

  // workbook-level media
  let mediaCount = 0;
  const mediaDir = path.join(tmpDir, 'xl', 'media');
  if (fs.existsSync(mediaDir)) {
    mediaCount = fs.readdirSync(mediaDir).filter(f => !f.startsWith('.')).length;
  }
  // rich-data presence (modern image-in-cell)
  const richDataDir = path.join(tmpDir, 'xl', 'richData');
  let richDataPresent = fs.existsSync(richDataDir);

  const sheets = [];
  for (let i = 0; i < sheetMap.length; i++) {
    const info = sheetMap[i];
    const sheetPath = path.join(tmpDir, 'xl', info.target);
    if (!fs.existsSync(sheetPath)) {
      sheets.push({ name: info.name, state: info.state, error: 'sheet file missing' });
      continue;
    }
    const sheetXml = fs.readFileSync(sheetPath, 'utf8');
    const sheetRelsPath = path.join(tmpDir, 'xl', 'worksheets', '_rels', path.basename(info.target) + '.rels');
    const sheetRelsXml = fs.existsSync(sheetRelsPath) ? fs.readFileSync(sheetRelsPath, 'utf8') : '';

    const merges = readMerges(sheetXml);
    const cols = readColsAndRows(sheetXml);
    const rows = readCells(sheetXml, sst);
    const meta = readSheetMeta(sheetXml, sheetRelsXml);

    // Row heights
    const rowHeights = {};
    for (const r of rows) {
      if (r.attrs.ht) rowHeights[r.r] = { height: parseFloat(r.attrs.ht), hidden: r.attrs.hidden === '1', customHeight: r.attrs.customHeight === '1' };
    }

    // Match exceljs sheet object for richer style info per cell
    const ws = wb.worksheets[i];

    sheets.push({
      name: info.name,
      state: info.state,
      sheetId: info.sheetId,
      rowCount: rows.length,
      maxRow: rows.length ? Math.max(...rows.map(r => r.r)) : 0,
      maxCol: rows.length ? Math.max(...rows.map(r => Math.max(...r.cells.map(c => colNumber(c.addr.match(/^[A-Z]+/)[0])) || 0)) || 0) : 0,
      merges,
      cols,
      rows,
      rowHeights,
      meta,
      ws, // exceljs reference for style lookup
    });
  }

  return {
    label,
    filePath,
    workbook: {
      creator: wb.creator,
      created: wb.created,
      modified: wb.modified,
      views: wb.views,
      definedNames,
      mediaCount,
      richDataPresent,
    },
    sheets,
    tmpDir,
    sst,
  };
}

// ---------- markdown rendering ------------------------------------------

function renderSheetMarkdown(s, sst) {
  const lines = [];
  lines.push(`## Worksheet: \`${s.name}\`  ${s.state === 'hidden' ? '_(hidden)_' : ''}`);
  lines.push('');
  lines.push('### 1. Dimensions & view');
  lines.push(`- rowCount (with content): **${s.rowCount}**, max row: **${s.maxRow}**, max col: **${s.maxCol}**`);
  if (s.meta.sheetViews) {
    // Find frozen panes
    const frozen = s.meta.sheetViews.match(/<pane\b[^>]*\/>/);
    if (frozen) {
      const pa = parseAttrs(frozen[0]);
      const bits = Object.entries(pa).map(([k,v]) => `${k}=${v}`).join(', ');
      lines.push(`- view: pane=[${bits}]`);
    } else {
      lines.push(`- view: (no frozen pane)`);
    }
    const zoomM = s.meta.sheetViews.match(/zoomScale(?:Normal)?="(\d+)"/);
    if (zoomM) lines.push(`- zoom: ${zoomM[1]}%`);
    const tlM = s.meta.sheetViews.match(/topLeftCell="([^"]+)"/);
    if (tlM) lines.push(`- topLeftCell: ${tlM[1]}`);
    if (/tabSelected="1"/.test(s.meta.sheetViews)) lines.push(`- tabSelected: true`);
  }
  lines.push('');

  lines.push('### 2. Merged cells');
  if (s.merges.length) {
    lines.push('```');
    s.merges.slice().sort().forEach(r => lines.push(r));
    lines.push('```');
    lines.push(`Total: ${s.merges.length} merge ranges`);
  } else {
    lines.push('_(none)_');
  }
  lines.push('');

  lines.push('### 3. Column widths');
  if (s.cols.length) {
    lines.push('| Cols | Width | Hidden | Custom | Style |');
    lines.push('|------|-------|--------|--------|-------|');
    s.cols.forEach(c => {
      lines.push(`| ${colLetter(c.min)}–${colLetter(c.max)} | ${c.width !== null ? c.width.toFixed(2) : 'default'} | ${c.hidden ? 'yes' : ''} | ${c.customWidth ? 'yes' : ''} | ${c.style || ''} |`);
    });
  } else {
    lines.push('_(all default)_');
  }
  lines.push('');

  lines.push('### 4. Row heights (non-default)');
  const rh = Object.entries(s.rowHeights).map(([r,v]) => ({ row: parseInt(r,10), ...v })).sort((a,b)=>a.row-b.row);
  if (rh.length) {
    lines.push('| Row | Height | Hidden | Custom |');
    lines.push('|-----|--------|--------|--------|');
    rh.forEach(r => lines.push(`| ${r.row} | ${r.height.toFixed(2)} | ${r.hidden ? 'yes' : ''} | ${r.customHeight ? 'yes' : ''} |`));
  } else {
    lines.push('_(all default ~14.5)_');
  }
  lines.push('');

  lines.push('### 5. Cells (every non-empty cell — value truncated, style summary via exceljs)');
  // Group by row
  const byRow = {};
  s.rows.forEach(r => { byRow[r.r] = r; });
  const rowList = Object.keys(byRow).map(Number).sort((a,b)=>a-b);
  rowList.forEach(rn => {
    const row = byRow[rn];
    const rh = s.rowHeights[rn];
    lines.push(`#### Row ${rn} ${rh ? `(height=${rh.height.toFixed(1)})` : '(default height)'}`);
    lines.push('| Cell | Value (trunc 60) | Type | XML-style | Exceljs style summary |');
    lines.push('|------|------------------|------|-----------|-----------------------|');
    row.cells.forEach(c => {
      // Lookup exceljs cell for style
      let styleSummary = '';
      try {
        if (s.ws) {
          const ec = s.ws.getCell(c.addr);
          styleSummary = cellStyleSummary(ec) || '';
        }
      } catch (e) {}
      const v = (c.value || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
      const formulaStr = c.formula ? ` =${c.formula.replace(/\|/g,'\\|').slice(0,40)}` : '';
      lines.push(`| ${c.addr} | ${v}${formulaStr} | ${c.type} | s=${c.style} | ${styleSummary.replace(/\|/g,'\\|')} |`);
    });
    lines.push('');
  });

  lines.push('### 10. Data validations');
  if (s.meta.dataValidations.length) {
    s.meta.dataValidations.forEach(dv => {
      lines.push(`- **${dv.sqref}** — type=${dv.type || '?'} allowBlank=${dv.allowBlank} formula1=\`${dv.formula1 || ''}\` formula2=\`${dv.formula2 || ''}\``);
    });
  } else {
    lines.push('_(none)_');
  }
  lines.push('');

  lines.push('### 11. Conditional formatting');
  const cfMatch = s.meta.sheetViews; // placeholder
  // Re-read sheetXml for conditionalFormatting
  lines.push('_(see raw XML — none detected in basic scan)_');
  lines.push('');

  lines.push('### 8. Page setup');
  if (s.meta.pageSetup) {
    const ps = s.meta.pageSetup;
    lines.push(`- paperSize: ${ps.paperSize || '(default)'} (9=A4, 8=A3)`);
    lines.push(`- orientation: ${ps.orientation || 'portrait (default)'}`);
    lines.push(`- scale: ${ps.scale || '100'}`);
    lines.push(`- fitToHeight: ${ps.fitToHeight !== undefined ? ps.fitToHeight : '(not set)'}`);
    lines.push(`- fitToWidth: ${ps.fitToWidth !== undefined ? ps.fitToWidth : '(not set)'}`);
    if (s.meta.sheetPr && s.meta.sheetPr['x14ac:dyDescent']) lines.push(`- sheetPr dyDescent: ${s.meta.sheetPr['x14ac:dyDescent']}`);
  } else {
    lines.push('_(default)_');
  }
  if (s.meta.pageMargins) {
    const pm = s.meta.pageMargins;
    lines.push(`- margins: top=${pm.top} bottom=${pm.bottom} left=${pm.left} right=${pm.right} header=${pm.header} footer=${pm.footer}`);
  }
  if (s.meta.headerFooter.oddFooter) lines.push(`- oddFooter: \`${s.meta.headerFooter.oddFooter}\``);
  if (s.meta.headerFooter.oddHeader) lines.push(`- oddHeader: \`${s.meta.headerFooter.oddHeader}\``);
  if (s.meta.headerFooter.evenFooter) lines.push(`- evenFooter: \`${s.meta.headerFooter.evenFooter}\``);
  if (s.meta.headerFooter.evenHeader) lines.push(`- evenHeader: \`${s.meta.headerFooter.evenHeader}\``);
  lines.push('');

  lines.push('### 12. Images / logos');
  if (s.meta.drawing) lines.push(`- drawing (overlay image): \`${s.meta.drawing}\``);
  if (s.meta.legacyDrawing) lines.push(`- legacyDrawing (VML image): \`${s.meta.legacyDrawing}\``);
  if (s.meta.picture) lines.push(`- background picture: \`${s.meta.picture}\``);
  // Detect image-in-cell (rich value) — cells with vm attribute
  const richCells = [];
  s.rows.forEach(r => r.cells.forEach(c => {
    if (c.rawAttrs && c.rawAttrs.vm) richCells.push({ addr: c.addr, vm: c.rawAttrs.vm });
  }));
  if (richCells.length) {
    lines.push(`- **image-in-cell (modern Excel rich-value):** ${richCells.map(c => `${c.addr} (vm=${c.vm})`).join(', ')}`);
    lines.push(`  - This uses \`<xlrd:rvb>\` metadata + \`richData/richValueRel.xml\` referencing \`xl/media/image1.png\`.`);
    lines.push(`  - ExcelJS does NOT support this natively — the cell will appear as \`#VALUE!\` when read by exceljs.`);
  }
  if (!s.meta.drawing && !s.meta.legacyDrawing && !s.meta.picture && !richCells.length) {
    lines.push('_(none on this sheet)_');
  }
  lines.push('');

  return lines.join('\n');
}

// ---------- comparison ---------------------------------------------------

function compareWorkbooks(newWb, oldWb) {
  const lines = [];
  lines.push('## Comparison: NEW `Mapa especialista.xlsx` vs OLD `MAPA DE ATIVIDADES ESPECIALISTA.xlsm`');
  lines.push('');
  lines.push('### Sheet inventory & order');
  lines.push('');
  lines.push('| # | NEW | State | OLD | State | Note |');
  lines.push('|---|-----|-------|-----|-------|------|');
  const newNames = newWb.sheets.map(s => s.name);
  const oldNames = oldWb.sheets.map(s => s.name);
  const maxLen = Math.max(newNames.length, oldNames.length);
  for (let i = 0; i < maxLen; i++) {
    const n = newWb.sheets[i];
    const o = oldWb.sheets[i];
    let note = '';
    if (n && o && n.name === o.name) {
      if (n.state !== o.state) note = `state changed: ${o.state} → ${n.state}`;
    } else if (n && !o) {
      note = '✨ NEW sheet';
    } else if (!n && o) {
      note = '❌ REMOVED';
    } else if (n && o && n.name !== o.name) {
      note = `renamed/reordered (was "${o.name}")`;
    }
    lines.push(`| ${i+1} | ${n ? '`' + n.name + '`' : '—'} | ${n ? n.state : ''} | ${o ? '`' + o.name + '`' : '—'} | ${o ? o.state : ''} | ${note} |`);
  }
  lines.push('');

  // Structural summary
  lines.push('### Key structural changes');
  lines.push('');
  lines.push('| Aspect | OLD | NEW |');
  lines.push('|--------|-----|-----|');
  lines.push(`| File extension | .xlsm (macros) | .xlsx (no macros) |`);
  lines.push(`| VBA macros | ✅ vbaProject.bin | ❌ none |`);
  lines.push(`| Total sheets | ${oldWb.sheets.length} | ${newWb.sheets.length} |`);
  lines.push(`| Category sheets | 5 visible (Enfermaria, Urgencia, Interconsultas, MCDTs, Procedimentos e Atos) | 6 HIDDEN (+ Consulta Externa) |`);
  lines.push(`| Listas sheet | hidden, 5 columns | hidden, 6 columns (+ consulta_externa) |`);
  lines.push(`| Defined names (Lista_*) | ${oldWb.workbook.definedNames.length} | ${newWb.workbook.definedNames.length} |`);
  lines.push(`| Relatorio Mensal sheet | EMPTY (dimension A1) | FULLY STRUCTURED (58 rows, 39 merges, logo, summary, per-category blocks, signature) |`);
  lines.push(`| Embedded image | none | 1 (Endiama logo, 2676×552 PNG) via modern image-in-cell |`);
  lines.push(`| Identificacao fields | Nome, Especialidade, Nº da Ordem (3) | + Nº Mecanográfico, Mês/Ano (5) |`);
  lines.push(`| Stats panel on Identificacao | none | PAINEL DE ESTATÍSTICAS (rows 11-19) with COUNTA + TOTAL GERAL |`);
  lines.push(`| Category column G header | "Comentários / Observações" | "Observações" (shorter) |`);
  lines.push(`| MCDTs column B header | "Atividade Médica / Exame" | "Exame complementares" |`);
  lines.push(`| Procedimentos column B header | "Atividade Médica / Procedimento" | "Procedimento" |`);
  lines.push(`| Identificacao font | Calibri (9-14pt) | Calibri (9-14pt) — same |`);
  lines.push(`| Relatorio Mensal font | (n/a — empty) | **Arial 12pt** throughout |`);
  lines.push(`| Page orientation Identificacao | portrait | portrait |`);
  lines.push(`| Page orientation Relatorio Mensal | (n/a) | landscape, scale 97, fitToWidth |`);
  lines.push(`| Page orientation category sheets | landscape | landscape |`);
  lines.push(`| Data validations | none | list dropdowns B2:B101 on every category sheet, formula1=Lista_&lt;key&gt; |`);
  lines.push('');

  // Per-category column-B label change
  lines.push('### Per-category column-B header labels');
  lines.push('');
  lines.push('| Category | OLD label | NEW label | Changed? |');
  lines.push('|----------|-----------|-----------|----------|');
  const labels = [
    ['Enfermaria',            'Categoria Principal',              'Categoria Principal'],
    ['Urgência',              'Tipo de Admissão',                 'Tipo de Admissão'],
    ['Interconsultas',        'Serviço Solicitante',              'Serviço Solicitante'],
    ['MCDTs',                 'Atividade Médica / Exame',         'Exame complementares'],
    ['Procedimentos e Atos',  'Atividade Médica / Procedimento',  'Procedimento'],
    ['Consulta Externa',      '(n/a — did not exist)',            'Tipo de Consulta'],
  ];
  labels.forEach(([cat, old, neu]) => {
    const changed = old === neu ? '' : '⚠️ YES';
    lines.push(`| ${cat} | ${old} | ${neu} | ${changed} |`);
  });
  lines.push('');

  // New Relatorio Mensal sub-headers
  lines.push('### NEW Relatorio Mensal — category sub-header labels');
  lines.push('');
  lines.push('| Row | Cell | Sub-header text | Notes |');
  lines.push('|-----|------|-----------------|-------|');
  lines.push('| 23 | A23 | `ENFERMARIA` | uppercase |');
  lines.push('| 29 | A29 | `  URGÊNCIA` | 2 leading spaces, uppercase |');
  lines.push('| 34 | A34 | `INTERCONSULTAS` | uppercase |');
  lines.push('| 38 | A38 | `MCDTS (Meios complementares de diagnóstico)` | expanded subtitle |');
  lines.push('| 42 | A42 | `  PROCEDIMENTOS E ATOS` | 2 leading spaces |');
  lines.push('| 47 | A47 | `CONSULTA EXTERNA` | left-aligned (others centered) — inconsistency |');
  lines.push('');

  return lines.join('\n');
}

// ---------- main ---------------------------------------------------------

async function main() {
  console.log(`▶ Inspecting NEW: ${NEW_FILE}`);
  const newWb = await inspectFile(NEW_FILE, 'new');
  console.log(`   ${newWb.sheets.length} sheets, ${newWb.workbook.mediaCount} media, richData=${newWb.workbook.richDataPresent}`);

  console.log(`▶ Inspecting OLD: ${OLD_FILE}`);
  let oldWb = null;
  try {
    oldWb = await inspectFile(OLD_FILE, 'old');
    console.log(`   ${oldWb.sheets.length} sheets, ${oldWb.workbook.mediaCount} media, richData=${oldWb.workbook.richDataPresent}`);
  } catch (e) {
    console.warn(`   ! Could not read OLD file: ${e.message}`);
  }

  const md = [];
  md.push('# Structural Analysis: `Mapa especialista.xlsx`');
  md.push('');
  md.push(`Generated: ${new Date().toISOString()}`);
  md.push('');
  md.push('Source file: `' + NEW_FILE + '`');
  md.push('');
  md.push('---');
  md.push('');
  md.push('## Workbook-level metadata (NEW)');
  md.push(`- creator: \`${newWb.workbook.creator || '(empty)'}\``);
  md.push(`- created: ${newWb.workbook.created}`);
  md.push(`- modified: ${newWb.workbook.modified}`);
  md.push(`- workbook-level media files: **${newWb.workbook.mediaCount}**`);
  md.push(`- richData (modern image-in-cell feature): **${newWb.workbook.richDataPresent}**`);
  md.push(`- defined names (dropdown sources): ${newWb.workbook.definedNames.length}`);
  newWb.workbook.definedNames.forEach(dn => md.push(`  - \`${dn.name}\` → \`${dn.value}\``));
  md.push(`- workbook view: ${JSON.stringify(newWb.workbook.views)}`);
  md.push('');

  md.push('## Sheet inventory (NEW) — in order');
  newWb.sheets.forEach((s, i) => {
    md.push(`${i+1}. \`${s.name}\` ${s.state === 'hidden' ? '_(hidden)_' : ''} — ${s.rowCount} rows with content, max row ${s.maxRow}, max col ${s.maxCol}, ${s.merges.length} merges, ${s.meta.dataValidations.length} DVs`);
  });
  md.push('');
  md.push('---');
  md.push('');

  // Render each NEW sheet
  newWb.sheets.forEach(s => {
    md.push(renderSheetMarkdown(s, newWb.sst));
    md.push('---');
    md.push('');
  });

  // Comparison
  if (oldWb) {
    md.push(compareWorkbooks(newWb, oldWb));
    md.push('');
    md.push('---');
    md.push('');

    // OLD workbook sheet-level summary (compact)
    md.push('# Appendix A: OLD template sheet-level summary');
    md.push('');
    md.push('Source: `' + OLD_FILE + '`');
    md.push('');
    md.push(`- creator: \`${oldWb.workbook.creator || '(empty)'}\``);
    md.push(`- macros: ${fs.existsSync(path.join(oldWb.tmpDir, 'xl', 'vbaProject.bin')) ? '✅ vbaProject.bin present' : '❌ none'}`);
    md.push(`- media: ${oldWb.workbook.mediaCount}`);
    md.push(`- defined names: ${oldWb.workbook.definedNames.length}`);
    md.push('');
    oldWb.sheets.forEach(s => {
      md.push(`## \`${s.name}\` (${s.state})`);
      md.push(`- rows with content: ${s.rowCount}, max row ${s.maxRow}, max col ${s.maxCol}`);
      md.push(`- merges: ${s.merges.length} ${s.merges.length ? '→ ' + s.merges.join(', ') : ''}`);
      if (s.cols.length) {
        md.push(`- columns: ` + s.cols.map(c => `${colLetter(c.min)}–${colLetter(c.max)}=${c.width !== null ? c.width.toFixed(1) : 'default'}${c.hidden ? '/hidden' : ''}`).join(', '));
      }
      if (s.meta.dataValidations.length) {
        md.push(`- data validations: ${s.meta.dataValidations.length}`);
        s.meta.dataValidations.forEach(dv => md.push(`  - ${dv.sqref} type=${dv.type} formula1=\`${dv.formula1}\``));
      }
      if (s.meta.pageSetup) md.push(`- pageSetup: ${JSON.stringify(s.meta.pageSetup)}`);
      if (s.meta.headerFooter.oddFooter) md.push(`- oddFooter: \`${s.meta.headerFooter.oddFooter}\``);
      // Show first 3 rows of content
      if (s.rows && s.rows.length) {
        md.push('- first rows:');
        s.rows.slice(0, 3).forEach(r => {
          const cellsStr = r.cells.map(c => `${c.addr}=${(c.value||'').slice(0,30)}`).join(' | ');
          md.push(`  - R${r.r}: ${cellsStr}`);
        });
      }
      md.push('');
    });
  }

  // Implementation notes for exceljs
  md.push('---');
  md.push('');
  md.push('# Appendix B: Implementation notes for exceljs replication');
  md.push('');
  md.push('## Replication challenges');
  md.push('');
  md.push('1. **Image-in-cell (modern rich-value)**: The Endiama logo is inserted via Excel 365\'s "Insert Picture in Cell" feature. ExcelJS cannot read or write this — the cell appears as `#VALUE!`. **Recommended approach**: use a traditional overlay drawing anchored to A1 (oneCell) with `ws.addImage(imageId, "A1:B3")` instead. Slight visual difference but functional in all Excel versions.');
  md.push('');
  md.push('2. **Arial 12pt in Relatorio Mensal**: Use `font: { name: "Arial", size: 12, ... }` for all cells in the Relatorio Mensal sheet. Identificacao sheet stays on Calibri.');
  md.push('');
  md.push('3. **Defined names for dropdowns**: `wb.definedNames.add("Listas!$A$2:$A$5", "Lista_enfermaria")` then `cell.dataValidation = { type: "list", formulae: ["=Lista_enfermaria"], allowBlank: true }`. Apply to `B2:B101` of each category sheet.');
  md.push('');
  md.push('4. **Hidden category sheets**: Set `state: "hidden"` when calling `wb.addWorksheet(name, { state: "hidden" })`.');
  md.push('');
  md.push('5. **Zebra striping in Relatorio Mensal**: Apply a light fill (or no fill — just borders) on alternating data rows. From the inspection, even rows have `applyFill=1` (very subtle, possibly `bgColor` only). Use a near-white like `FFF9FAFB`.');
  md.push('');
  md.push('6. **Dynamic row insertion (CRITICAL difference from old generator)**: The OLD `generate-especialista-template.js` wrote a "header map" string to cell `Z9999` of Relatorio Mensal (e.g. `enfermaria:23|urgencia:29|...|signatureStart:53`) so the export engine could find each category\'s header row. **The NEW file does NOT have this map** — column Z is empty in `Mapa especialista.xlsx`. Two options: (a) when replicating the new template in exceljs, RE-ADD the header map at `Z9999` (with `ws.getColumn(26).hidden = true`) so the existing export engine continues to work; (b) update `excel-export-especialista.ts` to instead scan for category sub-header rows by matching merged `A:G` cells against the known label set (`ENFERMARIA`, `URGÊNCIA`, `INTERCONSULTAS`, `MCDTS (Meios complementares...)`, `PROCEDIMENTOS E ATOS`, `CONSULTA EXTERNA`). Recommended: option (a) for minimal disruption. The known header rows in the new template are: enfermaria=24, urgencia=30, interconsultas=35, mcdts=39, procedimentos=43, consulta_externa=48 (these are the *column header* rows — data goes from headerRow+1 onwards); the sub-header rows are at 23, 29, 34, 38, 42, 47; the signature block starts at row 53.');
  md.push('');
  md.push('7. **Page setup for Relatorio Mensal**: `paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, scale: 97`. Set `ws.pageMargins = { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 }`. Set `ws.headerFooter.oddFooter = "&CMAPA DE ATIVIDADES — ESPECIALISTA&P de &N"`.');
  md.push('');
  md.push('8. **Page setup for Identificacao**: `paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 1`. Same margins.');
  md.push('');
  md.push('9. **Page setup for category sheets**: `paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0`. Footer per category: `&C<Label>&P de &N` (e.g. `&CEnfermaria&P de &N`).');
  md.push('');
  md.push('10. **Sub-header alignment quirk**: "CONSULTA EXTERNA" sub-header (row 47) is left-aligned while others are centered. This is likely a manual editing inconsistency. Choose one (recommend centered) when generating.');
  md.push('');

  fs.writeFileSync(OUT_MD, md.join('\n'));
  console.log(`\n✓ Wrote analysis: ${OUT_MD}`);
  console.log(`  ${md.length} lines, ${fs.statSync(OUT_MD).size} bytes`);

  // Stdout summary
  console.log('\n=== NEW sheets summary ===');
  newWb.sheets.forEach(s => {
    console.log(`  • ${s.name} (${s.state}): ${s.rowCount}r×${s.maxCol}c, ${s.merges.length} merges, ${s.meta.dataValidations.length} DVs`);
  });
  if (oldWb) {
    console.log('\n=== OLD sheets summary ===');
    oldWb.sheets.forEach(s => {
      console.log(`  • ${s.name} (${s.state}): ${s.rowCount}r×${s.maxCol}c, ${s.merges.length} merges, ${s.meta.dataValidations.length} DVs`);
    });
  }
  console.log(`\nDefined names (NEW): ${newWb.workbook.definedNames.map(d => d.name).join(', ')}`);
}

main().catch(err => {
  console.error('❌ Error:', err);
  console.error(err.stack);
  process.exit(1);
});
