"""Testlər üçün: yaddaşda baza, idarə olunan saat, WSGI sorğusu."""
import io
import json
import unittest
from datetime import datetime

from server import config, formats, status
from server.app import App

NIZAMI = {"address": "Nizami 12", "point": "40.3770,49.8450"}
TEBRIZ = {"address": "Təbriz 20, mənzil 4", "point": "40.4050,49.8700"}
BAKIXANOV = {"address": "Bakıxanov 5", "point": "40.4300,49.9500"}
OUTSIDE = {"address": "Gəncə", "point": "40.6800,46.3600"}


class AppCase(unittest.TestCase):
    couriers = (("Elvin", "+994501112233", "bike", (40.3800, 49.8450)),)

    def setUp(self):
        config.reset()
        self.at("2026-03-05T14:00:00")
        self.app = App()
        self.ids = {row[0]: self.app.couriers.add(*row) for row in self.couriers}
        self.addCleanup(formats.set_clock)
        self.addCleanup(self.app.db.close)

    def at(self, text):
        moment = datetime.fromisoformat(text)
        formats.set_clock(lambda: moment)

    def order(self, **extra):
        payload = {"customer": "Aytən", "phone": "050 123 45 67", "pickup": NIZAMI, "dropoff": TEBRIZ}
        return self.app.orders.create({**payload, **extra})

    def deliver(self, order_id):
        for step in (status.PICKED_UP, status.ON_WAY, status.DELIVERED):
            order = self.app.orders.change_status(order_id, step)
        return order

    def call(self, method, path, body=None, headers=None):
        raw = json.dumps(body).encode("utf-8") if body is not None else b""
        path, _, query = path.partition("?")
        seen = {}
        environ = {
            "REQUEST_METHOD": method, "PATH_INFO": path, "QUERY_STRING": query,
            "CONTENT_LENGTH": str(len(raw)), "wsgi.input": io.BytesIO(raw),
        }
        for name, value in (headers or {}).items():
            environ["HTTP_" + name.upper().replace("-", "_")] = value

        def start_response(line, head):
            seen["status"] = int(line.split()[0])
            seen["type"] = dict(head)["Content-Type"]

        text = b"".join(self.app(environ, start_response)).decode("utf-8")
        data = json.loads(text) if seen["type"].startswith("application/json") else text
        return seen["status"], data

    def messages(self):
        return [row["body"] for row in self.app.db.all("SELECT body FROM messages ORDER BY id")]
