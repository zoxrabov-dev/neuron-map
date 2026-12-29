import 'dart:async';
import 'package:flutter/foundation.dart';
import 'models.dart';

typedef Listener = void Function(CartState state);

enum CartStatus { empty, filled }

abstract class CartEvent {}

class ItemAdded extends CartEvent {
  ItemAdded(this.item, {this.qty = 1});
  final Item item;
  final int qty;
}

class CartBloc extends Bloc<CartEvent, CartState> with Diagnosticable implements Disposable {
  CartBloc(this._api) : super(CartState.initial()) {
    on<ItemAdded>(_onAdded);
  }

  factory CartBloc.fromJson(Map<String, dynamic> json) => CartBloc(Api(json['base_url'] as String));

  final Api _api;
  late final StreamSubscription<int> _sub;

  Future<void> _onAdded(ItemAdded event, Emitter<CartState> emit) async {
    emit(state.copyWith(loading: true));
    try {
      final cart = await _api.post('/cart', body: {'sku': event.item.sku, 'qty': event.qty});
      emit(CartState(items: cart.items));
    } on ApiException catch (e) {
      debugPrint('cart failed ${e.code}');
      rethrow;
    }
  }

  @override
  void dispose() {
    _sub.cancel();
    super.dispose();
  }

  bool get isEmpty => state.items.isEmpty;
  set limit(int v) => _api.limit = v;
}

extension MoneyFormat on num {
  String toMoney() => '${toStringAsFixed(2)} AZN';
}
