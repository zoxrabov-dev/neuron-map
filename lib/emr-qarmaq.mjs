// `qarmaq [qovluq]`: Claude Code-a qoşmaq üçün hazır ayar hissəsini və onun nə etdiyini GÖSTƏRİR; heç bir ayar faylına yazmır. `--json` — yalnız ayar hissəsi
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { dilSec } from './dil.mjs'; import { QARMAQ } from './dil-sozluk.mjs'; import { duzOxu } from './yerli.mjs';
const PAKET = path.resolve(import.meta.dirname, '..').replace(/\\/g, '/');
// node birbaşa açılır (qabıqsız): yolda boşluq və ya kiril hərfi olsa da işləyir. 10 saniyə — son hədd; qarmaq özü ən çoxu 8 saniyəyə çıxır
// yazı alətləri: daxili dördü və adında yazma sözü olan MCP alətləri (qarmaq.mjs-dəki siyahı ilə eyni)
const YAZI = 'Edit|Write|MultiEdit|NotebookEdit|mcp__.*(write|edit|create|update|patch|replace).*';
// tək cədvəl: hansı hadisəyə hansı alətlər. Həm «tor qarmaq»ın göstərdiyi ayar, həm də plaginin hooks/hooks.json faylı buradan qurulur
const CEDVEL = [['PreToolUse', YAZI], ['PostToolUse', `Read|${YAZI}|Bash|PowerShell`], ['PostToolUseFailure', 'Bash|PowerShell'], ['Stop']];
const qur = yer => { const is = { type: 'command', command: 'node', args: [`${yer}/qarmaq/qarmaq.mjs`], timeout: 10 }; return { hooks: Object.fromEntries(CEDVEL.map(([h, matcher]) => [h, [matcher ? { matcher, hooks: [is] } : { hooks: [is] }]])) }; };
export const ayar = qur(PAKET);
export const plaginMetni = JSON.stringify(qur('${CLAUDE_PLUGIN_ROOT}'), null, 2) + '\n';
// plaginin hooks.json faylı işləyirmi: paket plagin kimi quraşdırılıb və ya Claude Code ayarında plagin yandırılıb (yalnız oxunur)
function plaginAktivdir(kok) { if (/\/\.claude\/plugins\//.test(PAKET + '/') || (process.env.CLAUDE_PLUGIN_ROOT && path.resolve(process.env.CLAUDE_PLUGIN_ROOT).replace(/\\/g, '/') === PAKET)) return true;
  const F = [path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'settings.json'), ...['settings.json', 'settings.local.json'].map(f => path.join(kok || process.cwd(), '.claude', f))];
  return F.some(f => { try { return Object.entries(JSON.parse(String(duzOxu(f, 4 << 20) ?? '').replace(/^\uFEFF/, '')).enabledPlugins ?? {}).some(([k, v]) => v === true && k.startsWith('neuron-map@')); } catch { return false; } }); }

export default async function ({ soz, bay, yaz }) { const A = JSON.stringify(ayar, null, 2); if (bay.json) return yaz(A);
  const kok = soz[0] ? path.resolve(soz[0]).replace(/\\/g, '/') : null, qosulu = kok && fs.existsSync(path.join(kok, '.tor', 'ayar.json')), qos = `node "${PAKET}/tor.mjs" qos ${kok ? `"${kok}"` : '<qovluq>'}`, plagin = plaginAktivdir(kok);
  const D = QARMAQ[dilSec()]; if (D) return void process.stdout.write(D(kok ?? null, qos.replace(' qos ', ' connect ').replace('<qovluq>', '<project folder>'), qosulu, A, plagin) + '\n');
  yaz(`TOR · Claude Code qarmağı. Bu əmr yalnız göstərir: heç bir ayara yazmır, heç nə qoşmur.

NƏ EDİR
  Faylı oxuyanda      — bir dəfə deyir: bu fayla koddan görünməyən nə bağlıdır.
  Yazmazdan əvvəl     — yazı başqa yeri dəqiq qırırsa, bir dəfə saxlayır; qorunan yerə hər fərqli yazını saxlayır. Eyni yazının təkrarı keçir.
  Yazandan sonra      — qırılan əlaqəni, ehtimal olunan qırığı və gizli bağı deyir; əmrlə dəyişən faylı da görür.
  İş bitəndə          — dəqiq qırıq qalıbsa, bir dəfə saxlayır. Dəyən sınaqlar işləməyibsə, bir sətir xatırladır.
  Deməyə sözü yoxdursa, susur. Yalnız bu kompüterdə «qos» edilmiş layihədə işləyir.
  Adətən yarım saniyə çəkir. Böyük layihədə (minlərlə fayl) hər yoxlama (oxuyanda da, yazanda da) 8 saniyəyə qədər gözlədə bilər;
  çatdırmasa, işi saxlamır, amma yazıda «yoxlanmayıb» deyir.

QOŞMAQ${plagin ? '\n  ⚠ neuron-map plagini aktivdir: qarmaq artıq qoşulub. Aşağıdakı hissəni əlavə etmə, yoxsa hər hadisədə iki dəfə işləyər.' : ''}
  Claude Code plagini kimi quraşdırmısansa, 2-ci addım lazım deyil: qarmağı plaginin hooks/hooks.json faylı qoşur. İkisi birdən olsa, qarmaq iki dəfə işləyər.
  1. Layihəni bir dəfə tora qoş${qosulu ? ' (bu layihə artıq qoşulub)' : `:\n     ${qos}`}${qosulu ? '.' : ''}
  2. Aşağıdakı hissəni ayar faylına əlavə et. Orada «hooks» artıq varsa, silmə — siyahıların içinə əlavə et.
     Yalnız bir layihə üçün:  ${kok ?? '<layihə>'}/.claude/settings.json
     Hər layihə üçün:         ~/.claude/settings.json
  3. Claude Code-da /hooks yaz: qoşulan qarmaqların siyahısı orada görünür.

${A}

AYIRMAQ
  Həmin hissəni ayar faylından sil. Layihədə yalnız .tor/ qovluğu qalır, kod dəyişmir.`); }
