// Check a shot manifest (references/cinema/shot.schema.json) without rendering: errors (exit 1) and craft warnings.
//   node shotcheck.mjs <manifest.json>
import fs from 'fs'; import { validateManifest } from '../engine/kits/cinemath.js';
const f = process.argv[2]; if (!f) { console.log('usage: node shotcheck.mjs <manifest.json>'); process.exit(2); }
let m; try { m = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log('cannot read', f, '-', e.message); process.exit(1); }
const r = validateManifest(m);
for (const e of r.errors) console.log('ERROR  ', e); for (const w of r.warnings) console.log('warning', w);
console.log(`${m.shots?.length || 0} shots, ${(r.duration || 0).toFixed(2)} s: ${r.errors.length} errors, ${r.warnings.length} warnings`); process.exit(r.errors.length ? 1 : 0);
