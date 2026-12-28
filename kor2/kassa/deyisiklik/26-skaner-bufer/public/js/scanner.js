// Skaner klaviatura kimi yazır: rəqəmlər çox sürətlə gəlir, sonda Enter
(function (App) {
  var GAP = 60;
  var MIN_LENGTH = 5;
  var buffer = '';
  var last = 0;
  var hotkeys = {};

  function submit() {
    if (!buffer) return;
    if (buffer.length < MIN_LENGTH) return App.toast('Kod yarımçıq oxundu, yenidən göstərin', true);
    App.emit('scan', buffer);
  }

  function onKey(e) {
    var typing = e.target && e.target.tagName === 'INPUT';
    if (hotkeys[e.key] && !(typing && e.key === 'Delete')) {
      e.preventDefault();
      return App.run(hotkeys[e.key]);
    }
    var now = Date.now();
    if (now - last > GAP) buffer = '';
    last = now;
    if (e.key === 'Enter') return submit();
    if (e.key.length === 1) buffer += e.key;
  }

  App.hotkey = function (key, action) {
    hotkeys[key] = action;
  };

  document.addEventListener('keydown', onKey);
})(window.App);
