// Ümumi ad: qalan skriptlər App-ın üstünə yığılır
window.App = { token: null, user: null };

(function (App) {
  var listeners = {};
  var actions = {};
  var toastTimer = null;

  App.el = function (id) {
    return document.getElementById(id);
  };

  App.on = function (name, fn) {
    (listeners[name] = listeners[name] || []).push(fn);
  };

  App.emit = function (name, data) {
    (listeners[name] || []).forEach(function (fn) { fn(data); });
  };

  // Düymələr (data-action) və qısa düymələr eyni əmri çağırır
  App.action = function (name, fn) {
    actions[name] = fn;
  };

  App.run = function (name, el) {
    if (actions[name]) actions[name](el);
  };

  App.show = function (id) {
    App.el(id).classList.remove('is-hidden');
  };

  App.hide = function (id) {
    App.el(id).classList.add('is-hidden');
  };

  App.money = function (cents) {
    return (cents / 100).toFixed(2);
  };

  App.toCents = function (text) {
    return Math.round(parseFloat(String(text).replace(',', '.')) * 100);
  };

  App.toast = function (text, bad) {
    var box = App.el('toast');
    box.textContent = text;
    box.className = bad ? 'toast bad' : 'toast';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { App.hide('toast'); }, 3000);
  };

  // Seçim siyahısı: items = [{ text, value }]
  App.choose = function (title, items, fn) {
    var list = App.el('list-items');
    App.el('list-title').textContent = title;
    list.innerHTML = '';
    items.forEach(function (item) {
      var li = document.createElement('li');
      var button = document.createElement('button');
      button.textContent = item.text;
      button.addEventListener('click', function () {
        App.hide('list');
        fn(item.value);
      });
      li.appendChild(button);
      list.appendChild(li);
    });
    App.show('list');
  };

  function fail(res) {
    App.toast(res.message, true);
    if (res.code === 'NO_SHIFT') App.run('shift');
    if (res.code === 'SESSION') {
      App.token = null;
      App.show('login');
    }
  }

  App.send = function (command, data, done) {
    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/' + command);
    xhr.setRequestHeader('Content-Type', 'application/json');
    if (App.token) xhr.setRequestHeader('X-Kassa-Token', App.token);
    xhr.onload = function () {
      var res = JSON.parse(xhr.responseText);
      if (!res.ok) return fail(res);
      if (done) done(res.result);
    };
    xhr.onerror = function () { App.toast('Server cavab vermir', true); };
    xhr.send(JSON.stringify(data || {}));
  };

  function closeAll() {
    ['pay', 'receipt', 'return', 'list', 'shift', 'reports'].forEach(App.hide);
  }

  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el.getAttribute) {
      if (el.getAttribute('data-action')) return App.run(el.getAttribute('data-action'), el);
      el = el.parentNode;
    }
  });

  App.action('close', closeAll);
})(window.App);
