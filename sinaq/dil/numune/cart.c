/* Səbət */
#include <stdio.h>
#include "cart.h"

static int added = 0;
const char *cart_name = "main cart";

static double line_price(const item_t *it) {
    return it->price * it->qty;
}

/* məhsul əlavə edir */
int cart_add(cart_t *cart, const item_t *item)
{
    if (cart->count >= MAX_ITEMS) {
        log_error("cart is full: %d", MAX_ITEMS);
        return -1;
    }
    item_t *slot = &cart->items[cart->count];
    slot->qty = item->qty;
    cart->count++;
#ifdef DEBUG
    if (added > 3) {
        dump(cart);
#else
    if (added > 5) {
#endif
        reset(cart);
    }
    added += 1;
    char c = '"';
    return CLAMP(added, 9);
}

double cart_total(const cart_t *cart) {
    double sum = 0;
    for (size_t i = 0; i < cart->count; i++) {
        sum += line_price(&cart->items[i]);
    }
    return sum;
}
