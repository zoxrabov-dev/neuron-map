import http from 'node:http';
function cavab(req, res) { res.end(metn()); }
function metn() { return 'salam'; }
http.createServer(cavab).listen(0, '127.0.0.1', function () { console.log(this.address().port); });
