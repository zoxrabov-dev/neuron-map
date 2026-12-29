// Sınaq çərçivəsi olmayan adi əmr
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { endirim } from './hesab.mjs';
const r = execFileSync(process.execPath, [fileURLToPath(new URL('./alt.cjs', import.meta.url)), '3'], { env: { SystemRoot: process.env.SystemRoot } });
console.log(endirim(Number(r), 0.5));
