import fs from 'fs';
const p = 'E:/DeepSeek Harness/resources/app.asar';
const fd = fs.openSync(p, 'r');
const hb = Buffer.alloc(8);
fs.readSync(fd, hb, 0, 8, 0);
const size = hb.readUInt32LE(4);
const buf = Buffer.alloc(size);
fs.readSync(fd, buf, 0, size, 8);
fs.closeSync(fd);
const text = buf.toString('utf8').trim();
const json = JSON.parse(text);
const hits = [];
const js = [];
function walk(node, path) {
  if (!node.files) return;
  for (const [k, v] of Object.entries(node.files)) {
    const np = path ? path + '/' + k : k;
    if (v.files) walk(v, np);
    else if (typeof v.offset === 'string') {
      if (/\.(js|mjs|cjs)$/.test(k)) js.push([np, v]);
      if (/settings|Settings|general|General/.test(k) && !/locale|i18n|lang/.test(np)) hits.push(np);
    }
  }
}
walk(json, '');
console.log('js count', js.length);
console.log('hits:\n' + hits.slice(0, 60).join('\n'));
