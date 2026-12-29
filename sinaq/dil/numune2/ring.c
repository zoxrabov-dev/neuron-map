#include <stdlib.h>
#include "ring.h"
#include "util/log.h"

#define RING_MIN 8

struct ring {
    unsigned char *data;
    size_t head, tail;
    int (*on_full)(struct ring *r);
};

static struct ring *instances[RING_MIN];

struct ring *ring_new(size_t size)
{
    struct ring *r = malloc(sizeof(*r));
    if (!r)
        return NULL;
    r->data = calloc(size < RING_MIN ? RING_MIN : size, 1);
    r->head = r->tail = 0;
    r->on_full = default_full;
    register_ring(r);
    return r;
}

static inline int ring_space(const struct ring *r) { return (int)(r->tail - r->head); }

int ring_push(struct ring *r, unsigned char byte)
{
    if (ring_space(r) == 0) {
        if (r->on_full(r) < 0)
            goto fail;
    }
    r->data[r->tail++] = byte;
    return 0;
fail:
    log_warn("ring full");
    return -1;
}

static const struct command commands[] = {
    { "push", cmd_push },
    { "pop", cmd_pop },
};
