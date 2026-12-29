import 'package:flutter/material.dart';
import 'package:shop/models/order.dart';
import '../api/client.dart' as api;
import 'widgets/row.dart' show OrderRow;

const int maxItems = 50;

/// Sifariş səhifəsi
class OrderPage extends StatefulWidget {
  const OrderPage({super.key, required this.orderId, this.title = 'Orders'});

  final int orderId;
  final String title;

  @override
  State<OrderPage> createState() => _OrderPageState();
}

class _OrderPageState extends State<OrderPage> with LoggerMixin {
  final OrderRepo _repo = OrderRepo();
  List<Order> _orders = [];

  int get total => _orders.fold(0, (a, o) => a + o.total);

  // yükləyir
  Future<void> _load({bool force = false}) async {
    final res = await api.getJson('/orders/${widget.orderId}');
    final order = Order.fromJson(res['order']);
    setState(() {
      _orders.add(order);
    });
    await _repo.save(order, notify: force);
    if (_orders.length > maxItems) showWarning("Çox: $total");
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(widget.title),
        ElevatedButton(onPressed: () => _load(force: true), child: const Text('Yenilə')),
        for (final o in _orders) OrderRow(order: o),
      ],
    );
  }
}

void main() {
  runApp(OrderPage(orderId: 1));
  test('səbət boşdur', () {
    expect(cartTotal([]), 0);
  });
}
