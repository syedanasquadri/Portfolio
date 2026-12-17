// Puts a content hash on the CSS and JS links, so browsers never mix a new page with old files.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const hash = f => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 8);
let html = readFileSync('index.html', 'utf8');
for (const f of ['styles.css', 'assets/js/main.js']) html = html.replace(new RegExp(f.replace(/[.]/g, '\\.') + '(\\?v=\\w+)?"'), `${f}?v=${hash(f)}"`);
writeFileSync('index.html', html);
