import fs from 'fs';
import path from 'path';
const base = 'C:/Users/4399/.dsh/profiles/desktop/node_modules';
const ours = new Set([
  '@antfu', '@anthropic-ai', '@aws', '@aws-sdk', '@babel', '@borewit', '@braintree', '@chevrotain', '@codemirror', '@deepseek-ai', '@earendil-works', '@formkit', '@google', '@iconify', '@jimp', '@lezer', '@marijn', '@mermaid-js', '@modelcontextprotocol', '@protobufjs', '@smithy', '@stablelib', '@standard-schema', '@tencent-connect', '@tokenizer', '@types', '@ungap', '@upsetjs', '@xterm', 'any-base', 'argparse', 'await-to-js', 'aws-ssl-profiles', 'bmp-ts', 'ccount', 'character-entities', 'clsx', 'commander', 'cross-spawn', 'debug', 'decode-named-character-reference', 'dequal', 'devlop', 'escape-string-regexp', 'eventsource', 'eventsource-parser', 'exif-parser', 'file-type', 'generate-function', 'gifwrap', 'iconv-lite', 'ieee754', 'image-q', 'is-property', 'isexe', 'jimp', 'jose', 'jpeg-js', 'js-yaml', 'katex', 'long', 'longest-streak', 'lru.min', 'markdown-table', 'mdast-util-find-and-replace', 'mdast-util-from-markdown', 'mdast-util-gfm', 'mdast-util-gfm-autolink-literal', 'mdast-util-gfm-footnote', 'mdast-util-gfm-strikethrough', 'mdast-util-gfm-table', 'mdast-util-gfm-task-list-item', 'mdast-util-gfm', 'mdast-util-to-hast', 'mdast-util-to-string', 'micromark', 'micromark-core-commonmark', 'micromark-extension-gfm', 'micromark-extension-gfm-autolink-literal', 'micromark-extension-gfm-footnote', 'micromark-extension-gfm-strikethrough', 'micromark-extension-gfm-table', 'micromark-extension-gfm-tagfilter', 'micromark-extension-gfm-task-list-item', 'micromark-factory-destination', 'micromark-factory-label', 'micromark-factory-space', 'micromark-factory-title', 'micromark-factory-whitespace', 'micromark-util-character', 'micromark-util-chunked', 'micromark-util-classify-character', 'micromark-util-combine-extensions', 'micromark-util-decode-numeric-character-reference', 'micromark-util-decode-string', 'micromark-util-encode', 'micromark-util-html-tag-name', 'micromark-util-resolve-all', 'micromark-util-sanitize-uri', 'micromark-util-subtokenize', 'mime', 'ms', 'mysql2', 'omggif', 'pako', 'parse-bmfont-ascii', 'parse-bmfont-binary', 'parse-bmfont-xml', 'parse-bmfont-unicode', 'path-key', 'pixelmatch', 'pkce-challenge', 'pngjs', 'safer-buffer', 'sax', 'semver', 'shebang-command', 'shebang-regex', 'simple-xml-to-json', 'sql-escaper', 'strtok3', 'tinycolor2', 'token-types', 'uint8array-extras', 'undici', 'unist-util-find-after', 'unist-util-is', 'unist-util-position', 'unist-util-remove-position', 'unist-util-stringify-position', 'unist-util-visit', 'unist-util-visit-parents', 'utif', 'utif2', 'xml-parse-from-string', 'xml2js', 'xmlbuilder', 'zod', 'zwitch',
  '@dmh2002', '@dsh-ops', '@michengai', '@yxzpro'
]);
const results = [];
function scan(dir, depth) {
  if (depth > 3) return;
  let ents;
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of ents) {
    if (!e.isDirectory()) continue;
    const full = path.join(dir, e.name);
    if (e.name === 'node_modules') continue;
    let pkg = {};
    try { pkg = JSON.parse(fs.readFileSync(path.join(full, 'package.json'), 'utf8')); } catch {}
    const dsh = pkg.dsh || pkg['dsh-plugin'] || pkg['dsh-bundle'];
    if (dsh && (pkg.name && !pkg.name.startsWith('@deepseek-ai'))) {
      results.push({ name: pkg.name, ver: pkg.version, dir: full, hasDsh: Object.keys(dsh) });
    } else if (!pkg.name) {
      scan(full, depth + 1);
    }
  }
}
for (const n of fs.readdirSync(base)) {
  if (ours.has(n)) continue;
  const full = path.join(base, n);
  if (n.startsWith('@')) scan(full, 1);
  else {
    let pkg = {};
    try { pkg = JSON.parse(fs.readFileSync(path.join(full, 'package.json'), 'utf8')); } catch {}
    if (pkg.dsh || /^dsh-|guard|scalpel|market|bili/.test(n)) results.push({ name: pkg.name || n, ver: pkg.version, dir: full, keys: Object.keys(pkg).slice(0, 14) });
  }
}
for (const r of results) console.log(JSON.stringify(r));
