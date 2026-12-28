"""Koordinat hesabı: məsafə, zona, yol müddəti."""
from math import asin, cos, radians, sin, sqrt

from . import config

EARTH_KM = 6371.0


def parse_point(value):
    """"40.40,49.86" və ya [40.40, 49.86] -> (lat, lng)"""
    if isinstance(value, str):
        value = value.split(",")
    try:
        lat, lng = (float(part) for part in value)
    except (TypeError, ValueError):
        raise ValueError(f"nöqtə oxunmadı: {value!r}") from None
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        raise ValueError(f"nöqtə yer kürəsindən kənardır: {value!r}")
    return lat, lng


def point_text(lat, lng):
    return f"{lat:.5f},{lng:.5f}"


def distance_km(a, b):
    """İki nöqtə arasında düz xətt."""
    lat1, lng1, lat2, lng2 = map(radians, (*a, *b))
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lng2 - lng1) / 2) ** 2
    return round(2 * EARTH_KM * asin(sqrt(h)), 1)


def road_km(a, b):
    return distance_km(a, b) * config.get("tariff.road_factor")


def zone_of(lat, lng):
    """Qutular üst-üstə düşə bilər, birinci uyğun gələn götürülür."""
    for zone in config.get("zones"):
        south, west, north, east = zone["box"]
        if south <= lat <= north and west <= lng <= east:
            return zone["name"]
    return None


def route_text(*points):
    return ";".join(point_text(*point) for point in points)


def travel_minutes(km, vehicle):
    speed = config.get(f"couriers.speed.{vehicle}")
    return max(1, round(km / speed * 60))
