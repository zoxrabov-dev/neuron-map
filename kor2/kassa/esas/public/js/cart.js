(function (App) {
  var lines = [];
  var selected = -1;

  function qtyText(line) {
    return line.unit === 'kq' ? line.qty.toFixed(3) + ' kq' : String(line.qty);
  }

  function row(line, index) {
    var tr = document.createElement('tr');
    tr.className = index === selected ? 'active' : '';
    tr.setAttribute('data-action', 'select');
    tr.setAttribute('data-index', index);
    [line.name, qtyText(line), line.price, line.disc, line.sum].forEach(function (value) {
      var td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });
    return tr;
  }

  function render(cart) {
    var body = App.el('cart-lines');
    if (cart.lines.length !== lines.length) selected = cart.lines.length - 1;
    lines = cart.lines;
    body.innerHTML = '';
    lines.forEach(function (line, i) { body.appendChild(row(line, i)); });
    App.el('discount').textContent = cart.discount;
    App.el('total').textContent = cart.total;
    App.el('cart-empty').className = lines.length ? 'empty hidden' : 'empty';
  }

  function show(res) {
    render(res.cart);
  }

  function onScan(code) {
    App.send('scan', { code: code }, function (res) {
      if (res.sale) return App.emit('sale-found', res.sale);
      show(res);
    });
  }

  // Seçilmiş sətir üçün dəyər soruşur
  function ask(title, fn) {
    if (!lines[selected]) return App.toast('Əvvəl malı seçin');
    var value = window.prompt(title + ': ' + lines[selected].name);
    if (value) fn(value);
  }

  App.action('select', function (el) {
    selected = Number(el.getAttribute('data-index'));
    App.send('state', {}, show);
  });

  App.action('qty', function changeQty() {
    ask('Say', function (value) {
      App.send('cart.qty', { index: selected, qty: Number(value.replace(',', '.')) }, show);
    });
  });

  App.action('price', function changePrice() {
    ask('Yeni qiymət', function (value) {
      App.send('price.override', { index: selected, price: value }, show);
    });
  });

  App.action('remove', function removeLine() {
    if (lines[selected]) App.send('cart.remove', { index: selected }, show);
  });

  App.action('coupon', function addCoupon() {
    var code = window.prompt('Kupon kodu');
    if (code) App.send('cart.coupon', { code: code }, show);
  });

  App.action('park', function parkCart() {
    App.send('cart.park', { title: window.prompt('Müştərinin adı') }, show);
  });

  App.action('parked', function showParked() {
    App.send('cart.parked', {}, function (rows) {
      App.choose('Kənardakı səbətlər', rows.map(function (r) {
        return { text: r.title + ' — ' + r.total, value: r.id };
      }), function (id) {
        App.send('cart.restore', { id: id }, show);
      });
    });
  });

  App.action('find', function findProduct() {
    App.send('product.search', { q: window.prompt('Malın adı') || '' }, function (rows) {
      App.choose('Mallar', rows.map(function (p) {
        return { text: p.name + ' — ' + p.price, value: p.barcode };
      }), onScan);
    });
  });

  App.on('scan', onScan);
  App.hotkey('F2', 'find');
  App.hotkey('F4', 'park');
  App.hotkey('Delete', 'remove');

  App.cart = { render: render };
})(window.App);
