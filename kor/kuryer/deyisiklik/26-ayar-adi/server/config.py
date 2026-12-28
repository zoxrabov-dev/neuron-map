"""Ayar faylı: bir dəfə oxunur, dəyərlər nöqtəli adla götürülür."""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_FILE = ROOT / "config" / "settings.json"

_MISSING = object()
_cache = None


def load():
    global _cache
    if _cache is None:
        source = Path(os.environ.get("KURYER_SETTINGS") or DEFAULT_FILE)
        _cache = json.loads(source.read_text(encoding="utf-8"))
    return _cache


def reset():
    """Növbəti müraciətdə fayl yenidən oxunur."""
    global _cache
    _cache = None


def get(name, default=_MISSING):
    node = load()
    for part in name.split("."):
        if isinstance(node, dict) and part in node:
            node = node[part]
        elif default is not _MISSING:
            return default
        else:
            raise KeyError(f"ayar tapılmadı: {name}")
    return node


def public():
    """Brauzerə verilən hissə."""
    tariff = get("tariff")
    return {
        "currency": get("currency"),
        "tariff": {
            "base": tariff["base"],
            "included_km": tariff["included_km"],
            "per_km": tariff["per_km"],
            "road_factor": tariff["road_factor"],
        },
        "zones": [zone["name"] for zone in get("zones")],
        "map": get("map"),
        "max_weight": get("orders.max_weight"),
        "late_after_minutes": get("orders.late_after_minutes"),
    }
