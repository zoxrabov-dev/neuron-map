// Bash / PowerShell əmri sınağı HƏQİQƏTƏN işlədirmi və uğurlu çıxış kodu sınağın da keçdiyini göstərirmi.
// Qarmaq yalnız bütün əmrin çıxış kodunu görür: adını çəkmək (pip install pytest, cat jest.config.js) sınaq deyil;
// «cmd | tail» (pipefail-siz), «cmd || true», «cmd; echo», «cmd &», «x || cmd» — uğurlu bitsə də, sınağın keçdiyinə sübut deyil.

// əmr → [{ s: parçanın sözləri, op: onu növbəti parçadan ayıran }]. Dırnaq, şərh, yönləndirmə və heredoc nəzərə alınır
function parcalar(c, ps) {
  const P = [], H = []; let S = [], w = null, at = false;
  const elave = z => { w = (w ?? '') + z; }, soz = () => { if (w !== null) { if (at === 'heredoc') H.push(w); else if (!at) S.push(w); at = false; w = null; } };
  const ayir = op => { soz(); at = false; if (S.length) { P.push({ s: S, op }); S = []; } else if (P.length && op !== '\n' && op !== ';' && (op || P.at(-1).op !== '&')) P.at(-1).op = op; };
  const moterize = i => { for (let d = 1; ++i < c.length;) if (c[i] === '(') d++; else if (c[i] === ')' && !--d) break; return i; };
  for (let i = 0; i < c.length; i++) { const x = c[i], y = c[i + 1];
    if (x === (ps ? '`' : '\\')) { if (y === '\r' && c[i + 2] === '\n') i += 2; else if (y === '\n') i++; else { elave(y ?? ''); i++; } }
    else if (x === "'") { const j = c.indexOf("'", i + 1), k = j < 0 ? c.length : j; elave(c.slice(i + 1, k)); i = k; }
    else if (x === '"') { elave(''); for (i++; i < c.length && c[i] !== '"'; i++) { if (c[i] === (ps ? '`' : '\\') && '"\\$`'.includes(c[i + 1])) i++; elave(c[i]); } }
    else if (x === '$' && y === '(') { elave('$()'); i = moterize(i + 1); }
    else if (x === '`') { const j = c.indexOf('`', i + 1); elave('$()'); i = j < 0 ? c.length : j; }
    else if (x === '#' && w === null) { while (i + 1 < c.length && c[i + 1] !== '\n') i++; }
    else if (x === ' ' || x === '\t' || x === '\r') soz();
    else if (x === '\n') { ayir('\n'); while (H.length) { const son = H.shift(); for (let j = i + 1; ;) { let k = c.indexOf('\n', j); if (k < 0) k = c.length; i = k; if (c.slice(j, k).trim() === son || k === c.length) break; j = k + 1; } } }
    else if (x === '<' || x === '>' || (x === '&' && y === '>')) { if (/^\d+$/.test(w ?? '')) w = null; else soz(); let z = x; while ('<>&|-'.includes(c[i + 1] || ' ')) z += c[++i]; at = z === '<<' || z === '<<-' ? 'heredoc' : true; }
    else if (x === '&' && y === '&') { ayir('&&'); i++; }
    else if (x === '|') { if (y === '|') { ayir('||'); i++; } else { ayir('|'); if (y === '&') i++; } }
    else if (x === ';') ayir(';');
    else if (x === '&') { if (S.length || w !== null) ayir('&'); } // boş parçada «&» PowerShell-in çağırış işarəsidir
    else if (x === '(' || x === ')') soz();
    else elave(x);
  }
  ayir(''); return P;
}

const ad = z => String(z ?? '').split(/[\\/]/).at(-1).toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');
const QOSUCU = /^(pytest|py\.test|unittest|vitest|jest|mocha|phpunit|rspec|tox|nox|ctest)$/;
// bir parça sınaq işlədirmi: qoşucu əmr yerində dayanmalıdır (önündə yalnız dəyişən və ya başqa əmri işə salan söz)
function qosur(S, ps, derin) {
  let i = 0; const otur = (deyerli = /^$/) => { while (S[i]?.startsWith('-')) i += deyerli.test(S[i]) ? 2 : 1; };
  for (;;) { const t = S[i], a = ad(t);
    if (t === undefined) return false;
    if (/^[A-Za-z_]\w*=/.test(t) || t === '{') i++;
    else if (/^(time|nohup|command|exec|sudo|env|nice|cross-env|xvfb-run|stdbuf|npx|bunx|pnpx)$/.test(a)) { if (a === 'command' && /^-[vV]/.test(S[i + 1] ?? '')) return false; i++; otur(/^(-n|-u|-p|--package)$/); }
    else if (a === 'timeout') { i++; otur(/^(-k|-s|--kill-after|--signal)$/); i++; }
    else if (/^(python[\d.]*|py)$/.test(a)) { i++; while (S[i]?.startsWith('-') && S[i] !== '-m') { if (S[i] === '-c') return false; i += /^-[WX]$/.test(S[i]) ? 2 : 1; } if (S[i] === '-m') i++; else return ad(S[i]) === 'manage.py' && S[i + 1] === 'test'; }
    else if (/^(uv|poetry|pipenv|pdm|hatch|rye)$/.test(a) && S[i + 1] === 'run') { i += 2; otur(/^(--with|--python|-p|--extra|--group|--env-file|--directory|--project)$/); }
    else if (a === 'bundle' && S[i + 1] === 'exec') i += 2;
    else if (a === 'coverage' && S[i + 1] === 'run') { i += 2; otur(/^(--source|--omit|--include)$/); if (S[i - 1] !== '-m') return false; }
    else if (/^(npm|pnpm|yarn|bun)$/.test(a)) { i++; const D = /^(--prefix|-C|--dir|--cwd|--filter|-F|--workspace|-w)$/; otur(D); if (a === 'yarn' && S[i] === 'workspace') i += 2; const alt = S[i] ?? '';
      if (/^(t|tst)$|^test($|[:.\-])/.test(alt)) return !S.slice(i + 1).some(z => /^(--help|--version)$/.test(z));
      if (/^(run|run-script)$/.test(alt)) { i++; otur(D); if (/^test($|[:.\-])/.test(S[i] ?? '')) return true; if (a === 'npm') return false; }
      else if (/^(exec|dlx|x)$/.test(alt)) { i++; otur(D); if (S[i] === '--') i++; }
      else if (a === 'npm' || !QOSUCU.test(ad(alt))) return false; }
    else break;
  }
  const a = ad(S[i]), R = S.slice(i + 1), ilk = R.find(z => !/^[-+]/.test(z));
  if (/^(bash|sh|zsh|dash)$/.test(a)) { const k = R.findIndex(z => /^-[a-z]*c$/.test(z)); return k >= 0 && derin < 3 && sinaqIsleyir(R[k + 1] ?? '', ps, derin + 1); }
  if (R.some(z => /^(--help|--version|--collect-only|--co|--listTests|--no-run|--dry-run)$/.test(z))) return false;
  if (QOSUCU.test(a)) return ilk !== 'list';
  if (a === 'tor' || a === 'tor.mjs') return /^(yoxla|check)$/.test(ilk ?? '');
  if (a === 'node' || a === 'nodejs') { for (let k = 0; k < R.length; k++) { if (R[k] === '--test') return true; if (/^(-r|--require|--import|--loader|--experimental-loader|--env-file|--test-reporter|--test-reporter-destination|--test-concurrency|--test-name-pattern|--test-timeout|--conditions|-C)$/.test(R[k])) k++; else if (!R[k].startsWith('-')) return ad(R[k]) === 'tor.mjs' && /^(yoxla|check)$/.test(R[k + 1] ?? ''); } return false; }
  if (a === 'make') return !R.includes('-n') && R.some(z => /^(test|tests|check)([-_].*)?$/.test(z));
  if (/^(mvn|mvnw|gradle|gradlew)$/.test(a)) return R.some(z => /(^|:)(test|verify)$/.test(z));
  if (a === 'cargo') return /^(test|nextest)$/.test(ilk ?? '');
  if (a === 'playwright' || a === 'manage.py' || /^(go|dotnet|deno|swift|mix|rake|composer)$/.test(a)) return ilk === 'test' || (a === 'composer' && ilk === 'run' && R.includes('test'));
  return false;
}

export function sinaqIsleyir(c, ps = false, derin = 0) {
  const P = parcalar(String(c), ps), set = re => P.some(p => p.s[0] === 'set' && re.test(p.s.join(' '))), pipefail = set(/-[a-z]*o pipefail/), errexit = set(/ -[a-z]*e|-o errexit/);
  return P.some((p, i) => { if (P[i - 1]?.op === '||' || !qosur(p.s, ps, derin)) return false;
    let j = i; for (; P[j].op === '|'; j++) if (!pipefail) return false;
    // sınağın uğursuzluğu əmrin sonunadək çatmalıdır
    for (; j < P.length; j++) { const op = P[j].op; if (op === '&&' || op === '|' || (errexit && (op === ';' || op === '\n'))) continue; if (op === '') break;
      const n = P[j + 1]?.s ?? []; if (op === '||' && (n[0] === 'false' || (n[0] === 'exit' && n[1] !== '0'))) { j++; continue; } return false; }
    return true; });
}
