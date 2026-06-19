// ============================================================
// inline-single-file.js
// Pega na pasta Legado-Portable/ e gera um único ficheiro HTML
// com todo o CSS, JS, imagens e manifest inline em base64.
//
// Resultado: /home/z/my-project/download/Legado-Standalone.html
// ============================================================

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORTABLE_DIR = path.join(ROOT, 'download', 'Legado-Portable');
const HTML_IN = path.join(PORTABLE_DIR, 'index.html');
const OUT_PATH = path.join(ROOT, 'download', 'Legado-Standalone.html');

console.log('[inline-single-file] A gerar Legado-Standalone.html a partir de download/Legado-Portable/...');

if (!fs.existsSync(HTML_IN)) {
  console.error('[inline-single-file] index.html não encontrado em', HTML_IN);
  process.exit(1);
}

let html = fs.readFileSync(HTML_IN, 'utf8');
const htmlSize = Buffer.byteLength(html);
console.log(`[inline-single-file] HTML original: ${htmlSize} bytes`);

// 1. Inlinar CSS (link rel="stylesheet" href="./_next/static/css/...")
html = inlineCss(html);
// 2. Inlinar JS (script src="./_next/static/chunks/...")
html = inlineJs(html);
// 3. Inlinar imagens (img src + link rel icon)
html = inlineImages(html);
// 4. Inlinar manifest.json
html = inlineManifest(html);
// 5. Inlinar woff2 fonts referenciados em CSS já foram inlined no passo 1
//    (estão dentro do CSS como url(./_next/static/media/...))

fs.writeFileSync(OUT_PATH, html, 'utf8');
const finalSize = Buffer.byteLength(html);
console.log(`[inline-single-file] Concluído!`);
console.log(`[inline-single-file]   Ficheiro: ${OUT_PATH}`);
console.log(`[inline-single-file]   Tamanho: ${(finalSize / 1024 / 1024).toFixed(2)} MB (${finalSize} bytes)`);

// ============================================================
// Helpers
// ============================================================

function resolveAsset(href) {
  // href começa com "./" — remover e juntar a PORTABLE_DIR
  const clean = href.replace(/^\.?\//, '');
  return path.join(PORTABLE_DIR, clean);
}

function inlineCss(html) {
  const pattern = /<link[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
  return html.replace(pattern, (match, href) => {
    if (!href.includes('_next/static/css/')) return match;
    const file = resolveAsset(href);
    if (!fs.existsSync(file)) {
      console.warn(`  CSS não encontrado: ${href}`);
      return match;
    }
    const css = fs.readFileSync(file, 'utf8');
    // Substituir referências a fonts (./_next/static/media/*.woff2) por data URIs
    const cssInlined = inlineFontUrls(css);
    console.log(`  Inlined CSS: ${href} (${(css.length / 1024).toFixed(1)} KB)`);
    return `<style>\n${cssInlined}\n</style>`;
  });
}

function inlineFontUrls(css) {
  return css.replace(/url\(\s*['"]?(\.\/)?([^'")]+\.woff2?)['"]?\s*\)/gi, (match, prefix, fontPath) => {
    if (!fontPath.startsWith('_next/')) return match;
    const file = resolveAsset(fontPath);
    if (!fs.existsSync(file)) return match;
    const buf = fs.readFileSync(file);
    const ext = fontPath.toLowerCase().endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream';
    return `url(data:${ext};base64,${buf.toString('base64')})`;
  });
}

function inlineJs(html) {
  const pattern = /<script[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi;
  return html.replace(pattern, (match, src) => {
    if (!src.includes('_next/static/')) return match;
    const file = resolveAsset(src);
    if (!fs.existsSync(file)) {
      console.warn(`  JS não encontrado: ${src}`);
      return match;
    }
    const js = fs.readFileSync(file, 'utf8');
    console.log(`  Inlined JS: ${src} (${(js.length / 1024).toFixed(1)} KB)`);
    return `<script>\n${js}\n</script>`;
  });
}

function inlineImages(html) {
  // <img src="./logo.png">
  html = html.replace(/<img[^>]*src=["'](\.\/)?([^"']+)["'][^>]*>/gi, (match, prefix, src) => {
    if (src.startsWith('data:') || src.startsWith('http')) return match;
    const file = resolveAsset(src);
    if (!fs.existsSync(file)) return match;
    const ext = path.extname(src).slice(1).toLowerCase();
    const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    const buf = fs.readFileSync(file);
    const dataUri = `data:${mime};base64,${buf.toString('base64')}`;
    console.log(`  Inlined IMG: ${src} (${(buf.length / 1024).toFixed(1)} KB)`);
    return match.replace(/src=["'](\.\/)?[^"']+["']/, `src="${dataUri}"`);
  });
  // <link rel="icon" href="./favicon.png">
  html = html.replace(/<link[^>]*href=["'](\.\/)?([^"']+)["'][^>]*>/gi, (match, prefix, href) => {
    if (href.startsWith('data:') || href.startsWith('http')) return match;
    if (!/\.(png|jpg|jpeg|svg|ico|gif)$/i.test(href)) return match;
    const file = resolveAsset(href);
    if (!fs.existsSync(file)) return match;
    const ext = path.extname(href).slice(1).toLowerCase();
    const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    const buf = fs.readFileSync(file);
    const dataUri = `data:${mime};base64,${buf.toString('base64')}`;
    console.log(`  Inlined LINK: ${href} (${(buf.length / 1024).toFixed(1)} KB)`);
    return match.replace(/href=["'](\.\/)?[^"']+["']/, `href="${dataUri}"`);
  });
  return html;
}

function inlineManifest(html) {
  return html.replace(/<link[^>]*rel=["']manifest["'][^>]*href=["']([^"']+)["'][^>]*>/gi, (match, href) => {
    const file = resolveAsset(href);
    if (!fs.existsSync(file)) return match;
    const json = fs.readFileSync(file, 'utf8');
    console.log(`  Inlined JSON: ${href}`);
    return `<link rel="manifest" href='data:application/manifest+json,${encodeURIComponent(json)}'>`;
  });
}
