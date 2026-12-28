// Ödəniş, çek və qaytarma pəncərələri
(function (App) {
  var TYPES = ['cash', 'card', 'gift'];
  var sale = null;

  function due() {
    return Math.round(Number(App.el('total').textContent) * 100);
  }

  function entered(type) {
    return App.toCents(App.el('pay-' + type).value) || 0;
  }

  function update() {
    var paid = TYPES.reduce(function (sum, type) { return sum + entered(type); }, 0);
    App.el('pay-change').textContent = App.money(Math.max(0, paid - due()));
    App.el('pay-ok').disabled = paid < due();
  }

  function open() {
    if (!due()) return App.toast('Səbət boşdur');
    App.el('pay-due').textContent = App.el('total').textContent;
    TYPES.forEach(function (type) { App.el('pay-' + type).value = ''; });
    App.show('pay');
    App.el('pay-cash').focus();
    update();
  }

  function byCard() {
    TYPES.forEach(function (type) { App.el('pay-' + type).value = ''; });
    App.el('pay-card').value = App.money(due());
    update();
  }

  function showReceipt(text) {
    App.el('receipt-text').textContent = text;
    App.show('receipt');
  }

  function confirm() {
    var payments = TYPES.filter(function (type) { return entered(type) > 0; }).map(function (type) {
      return { type: type, amount: entered(type) };
    });
    App.send('sale.pay', { payments: payments }, function (res) {
      App.hide('pay');
      App.cart.render(res.cart);
      showReceipt(res.receipt);
      if (res.low.length) App.toast('Azalıb: ' + res.low.join(', '));
    });
  }

  function lastSales() {
    App.send('sale.last', { count: 10 }, function (rows) {
      App.choose('Son çeklər', rows.map(function (r) {
        return { text: r.no + ' — ' + r.total, value: r.no };
      }), function (no) {
        App.send('sale.reprint', { no: no }, showReceipt);
      });
    });
  }

  function openReturn(found) {
    var box = App.el('return-lines');
    sale = found;
    box.innerHTML = '';
    App.el('return-no').textContent = sale.no;
    App.el('return-reason').value = '';
    sale.lines.forEach(function (line) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      label.textContent = line.name + ' (qalan ' + line.qty + ')';
      input.id = 'return-qty-' + line.line;
      input.value = '0';
      label.appendChild(input);
      box.appendChild(label);
    });
    App.show('return');
  }

  function confirmReturn() {
    var items = sale.lines.map(function (line) {
      return { line: line.line, qty: Number(App.el('return-qty-' + line.line).value.replace(',', '.')) };
    }).filter(function (item) { return item.qty > 0; });
    App.send('return.create', { no: sale.no, items: items, reason: App.el('return-reason').value }, function (res) {
      App.hide('return');
      App.toast('Qaytarıldı: ' + res.total);
    });
  }

  TYPES.forEach(function (type) {
    App.el('pay-' + type).addEventListener('input', update);
  });
  App.action('pay', open);
  App.action('pay-by-card', byCard);
  App.action('pay-confirm', confirm);
  App.action('last', lastSales);
  App.action('return-confirm', confirmReturn);
  App.on('sale-found', openReturn);
  App.hotkey('F9', 'pay');
})(window.App);
