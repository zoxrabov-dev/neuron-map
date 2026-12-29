#ifndef CART_H
#define CART_H
#include <stddef.h>
#include "item.h"

#define MAX_ITEMS 50
#define CLAMP(x, hi) ((x) > (hi) ? (hi) : (x))

typedef struct cart {
    item_t *items;
    size_t count;
    double total;
} cart_t;

typedef enum { CART_OPEN, CART_PAID = 3 } cart_state_t;

int cart_add(cart_t *cart, const item_t *item);
double cart_total(const cart_t *cart);

#endif
