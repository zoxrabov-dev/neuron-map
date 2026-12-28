"""Sifarişin halları və icazəli keçidlər."""

NEW = "new"
ASSIGNED = "assigned"
PICKED_UP = "picked_up"
ON_WAY = "in_transit"
DELIVERED = "delivered"
RETURNED = "returned"
CANCELLED = "cancelled"

FLOW = {
    NEW: (ASSIGNED, CANCELLED),
    ASSIGNED: (PICKED_UP, NEW, CANCELLED),
    PICKED_UP: (ON_WAY, RETURNED),
    ON_WAY: (DELIVERED, RETURNED),
    DELIVERED: (),
    RETURNED: (),
    CANCELLED: (),
}

ALL = tuple(FLOW)
FINAL = tuple(name for name, following in FLOW.items() if not following)
ACTIVE = tuple(name for name in ALL if name not in FINAL)


class InvalidMove(ValueError):
    def __init__(self, current, wanted):
        super().__init__(f"{current} -> {wanted} keçidi yoxdur")
        self.current = current
        self.wanted = wanted


def can_move(current, wanted):
    return wanted in FLOW.get(current, ())


def check_move(current, wanted):
    if not can_move(current, wanted):
        raise InvalidMove(current, wanted)


def is_final(name):
    return name in FINAL
