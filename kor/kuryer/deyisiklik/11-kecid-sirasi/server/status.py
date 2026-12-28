"""Sifarişin halları və icazəli keçidlər."""

NEW = "new"
ASSIGNED = "assigned"
PICKED_UP = "picked_up"
ON_WAY = "on_way"
DELIVERED = "delivered"
RETURNED = "returned"
CANCELLED = "cancelled"

ALL = (NEW, ASSIGNED, PICKED_UP, ON_WAY, DELIVERED, RETURNED, CANCELLED)
FINAL = (DELIVERED, RETURNED, CANCELLED)
ACTIVE = tuple(name for name in ALL if name not in FINAL)


class InvalidMove(ValueError):
    def __init__(self, current, wanted):
        super().__init__(f"{current} -> {wanted} keçidi yoxdur")
        self.current = current
        self.wanted = wanted


def can_move(current, wanted):
    """Yalnız irəli; geri qayıtmaq bir halda olur: kuryer imtina edəndə."""
    if current not in ALL or wanted not in ALL or current in FINAL:
        return False
    if (current, wanted) == (ASSIGNED, NEW):
        return True
    return ALL.index(wanted) > ALL.index(current)


def check_move(current, wanted):
    if not can_move(current, wanted):
        raise InvalidMove(current, wanted)


def is_final(name):
    return name in FINAL
