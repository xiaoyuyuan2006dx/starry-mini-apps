// Zero-dependency static bundler: compiles modular ES files in src/ into clean dist/
// with zero external runtime dependencies, zero sourcemaps, and relative paths only.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');

const MODULE_ORDER = [
  'state.js',
  'sky.js',
  'landscape.js',
  'water.js',
  'renderer.js',
  'audio.js',
  'postcard.js',
  'main.js',
];

function stripModuleSyntax(code) {
  return code
    // Remove import { ... } from './...'; (single or multi-line)
    .replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*/g, '')
    // Replace export function / export const / export let
    .replace(/\bexport\s+(function|const|let|class)\b/g, '$1');
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

let bundle = '(function () {\n"use strict";\n\n';
for (const file of MODULE_ORDER) {
  const fullPath = path.join(srcDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  bundle += `// --- ${file} ---\n${stripModuleSyntax(raw)}\n\n`;
}
bundle += '})();\n';

fs.writeFileSync(path.join(distDir, 'app.js'), bundle, 'utf8');
fs.copyFileSync(path.join(srcDir, 'style.css'), path.join(distDir, 'style.css'));
fs.copyFileSync(path.join(srcDir, 'index.html'), path.join(distDir, 'index.html'));

const files = fs.readdirSync(distDir);
console.log('Built dist/ files:', files);
for (const f of files) {
  const st = fs.statSync(path.join(distDir, f));
  console.log(`  ${f}: ${st.size} bytes`);
}
