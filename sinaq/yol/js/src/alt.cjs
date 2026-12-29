// Alt proses kimi açılır
const { evvel } = require('./alt-is.cjs');
function esas(n) { return evvel(n) + 1; }
process.on('exit', () => sonda());
function sonda() { return 1; }
console.log(esas(Number(process.argv[2])));
