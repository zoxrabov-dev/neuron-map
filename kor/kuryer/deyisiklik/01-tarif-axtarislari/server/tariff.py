"""Çatdırılmanın qiyməti: hissə-hissə toplanır ki, qəbzdə görünsün."""
from dataclasses import dataclass, field

from . import config


@dataclass
class Quote:
    parts: list = field(default_factory=list)

    def add(self, code, amount):
        if amount:
            self.parts.append([code, amount])

    @property
    def total(self):
        return sum(amount for _, amount in self.parts)


def is_night(moment):
    night = config.get("tariff.night")
    return moment.hour >= night["from"] or moment.hour < night["to"]


def weight_add(weight):
    steps = config.get("tariff.weight_steps")
    add = next((step["add"] for step in steps if weight <= step["up_to"]), None)
    if add is None:
        raise ValueError(f"çəki həddən artıqdır: {weight}")
    return add


def zone_add(name):
    adds = {zone["name"]: zone["add"] for zone in config.get("zones")}
    if name not in adds:
        raise ValueError(f"zona tanınmır: {name}")
    return adds[name]


def quote(km, weight, zone, moment, express=False, discount_percent=0):
    rules = config.get("tariff")
    result = Quote()
    result.add("base", rules["base"])
    result.add("distance", round(max(0, km - rules["free_km"]) * rules["per_km"]))
    result.add("weight", weight_add(weight))
    result.add("zone", zone_add(zone))
    if is_night(moment):
        result.add("night", round(result.total * (rules["night"]["factor"] - 1)))
    if express:
        result.add("express", round(result.total * (rules["express_factor"] - 1)))
    if discount_percent:
        result.add("discount", -round(result.total * discount_percent / 100))
    return result
