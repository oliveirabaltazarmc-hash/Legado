// ============================================================
// generate-embedded-assets.js
// Confirma que os assets estáticos necessários existem em public/.
// (Antigamente gerava base64 embedded; hoje em dia os assets são
//  fetched em runtime via fetch('/template.xlsx') etc.)
// ============================================================

const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const REQUIRED_ASSETS = [
  'template.xlsx',
  'MAPA DE ATIVIDADES ESPECIALISTA.xlsm',
  'logo-endiama.png',
  'logo.png',
  'manifest.json',
  'sw.js',
  'icon-192.png',
  'icon-512.png',
];

console.log('[generate-embedded-assets] A verificar assets em public/...');
let missing = 0;
for (const asset of REQUIRED_ASSETS) {
  const p = path.join(PUBLIC_DIR, asset);
  if (fs.existsSync(p)) {
    const size = fs.statSync(p).size;
    console.log(`  ✓ ${asset} (${(size / 1024).toFixed(1)} KB)`);
  } else {
    console.log(`  ✗ ${asset} — EM FALTA`);
    missing++;
  }
}

if (missing > 0) {
  console.error(`[generate-embedded-assets] ${missing} ficheiro(s) em falta!`);
  process.exit(1);
}
console.log('[generate-embedded-assets] Concluído: todos os assets presentes.');
