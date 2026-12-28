// Giriş, növbə və hesabatlar
(function (App) {
  var shift = null;

  function setShift(value) {
    var badge = App.el('shift-badge');
    shift = value;
    badge.textContent = shift ? 'Növbə ' + shift.id : 'Növbə bağlıdır';
    badge.className = shift ? 'badge on' : 'badge';
    App.el('shift-start').classList.toggle('is-hidden', !!shift);
    App.el('shift-end').classList.toggle('is-hidden', !shift);
  }

  function login() {
    var data = { id: App.el('login-name').value, pin: App.el('login-pin').value };
    App.el('login-pin').value = '';
    App.send('login', data, function (res) {
      App.token = res.token;
      App.user = res.user;
      App.el('cashier').textContent = res.user.name;
      App.hide('login');
      App.send('state', {}, function (state) {
        setShift(state.shift);
        App.cart.render(state.cart);
      });
    });
  }

  function logout() {
    App.send('logout', {}, function () {
      App.token = App.user = null;
      App.el('cashier').textContent = '';
      App.show('login');
    });
  }

  function loadStaff() {
    App.send('staff.list', {}, function (rows) {
      var select = App.el('login-name');
      select.innerHTML = '';
      rows.forEach(function (row) {
        var option = document.createElement('option');
        option.value = row.id;
        option.textContent = row.name;
        select.appendChild(option);
      });
    });
  }

  function showShift() {
    App.el('z-text').textContent = '';
    App.el('shift-float').value = '';
    App.el('shift-counted').value = '';
    App.show('shift');
  }

  function openShift() {
    App.send('shift.open', { float: App.el('shift-float').value }, function (res) {
      setShift(res.shift);
      App.hide('shift');
    });
  }

  function closeShift() {
    App.send('shift.close', { counted: App.el('shift-counted').value }, function (res) {
      setShift(null);
      App.el('z-text').textContent = res.text;
    });
  }

  function query() {
    return {
      name: App.el('report-name').value,
      from: App.el('report-from').value,
      to: App.el('report-to').value
    };
  }

  function tr(cells, className) {
    var row = document.createElement('tr');
    row.className = className || '';
    cells.forEach(function (value) {
      var td = document.createElement('td');
      td.textContent = value;
      row.appendChild(td);
    });
    return row;
  }

  function showReport() {
    App.send('report.run', query(), function (report) {
      var body = App.el('report-rows');
      function text(column, value) {
        return column.type === 'money' ? App.money(value) : value;
      }
      body.innerHTML = '';
      body.appendChild(tr(report.columns.map(function (c) { return c.title; }), 'head'));
      report.rows.forEach(function (row) {
        body.appendChild(tr(report.columns.map(function (c) { return text(c, row[c.key]); })));
      });
      body.appendChild(tr(report.columns.map(function (c, i) {
        if (c.key in report.totals) return text(c, report.totals[c.key]);
        return i === 0 ? 'Cəmi' : '';
      }), 'total'));
    });
  }

  function downloadCsv() {
    App.send('report.csv', query(), function (res) {
      var link = document.createElement('a');
      link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + res.body);
      link.download = res.file;
      link.click();
    });
  }

  App.action('login', login);
  App.action('logout', logout);
  App.action('shift', showShift);
  App.action('shift-open', openShift);
  App.action('shift-close', closeShift);
  App.action('reports', function () { App.show('reports'); });
  App.action('report-show', showReport);
  App.action('report-csv', downloadCsv);
  App.hotkey('F8', 'shift');

  loadStaff();
})(window.App);
