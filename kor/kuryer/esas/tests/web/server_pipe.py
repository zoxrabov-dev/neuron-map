"""Əsl arxa tərəf stdin/stdout üzərindən: hər sətir bir sorğu, bir cavab."""
import io
import json
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from server import formats  # noqa: E402
from server.app import App  # noqa: E402

COURIERS = (
    ("Elvin", "+994501112233", "bike", (40.4100, 49.8680), True),
    ("Rauf", "+994703334455", "foot", (40.3700, 49.8400), True),
    ("Nigar", "+994553334455", "car", (40.4000, 49.8600), False),
)


def fresh():
    app = App()
    for name, phone, vehicle, point, on in COURIERS:
        app.couriers.add(name, phone, vehicle, point, on)
    return app


def handle(app, ask):
    body = (ask.get("body") or "").encode("utf-8")
    seen = {}
    path, _, query = ask["path"].partition("?")
    environ = {
        "REQUEST_METHOD": ask["method"],
        "PATH_INFO": path,
        "QUERY_STRING": query,
        "CONTENT_LENGTH": str(len(body)),
        "wsgi.input": io.BytesIO(body),
    }
    for name, value in ask.get("headers", {}).items():
        environ["HTTP_" + name.upper().replace("-", "_")] = value

    def start_response(line, headers):
        seen.update(status=int(line.split()[0]), type=dict(headers)["Content-Type"])

    seen["body"] = b"".join(app(environ, start_response)).decode("utf-8")
    return seen


def main():
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    app = fresh()
    for line in sys.stdin:
        ask = json.loads(line)
        if "now" in ask:
            moment = datetime.fromisoformat(ask["now"])
            formats.set_clock(lambda: moment)
            answer = {}
        elif "reset" in ask:
            app, answer = fresh(), {}
        else:
            answer = handle(app, ask)
        print(json.dumps(answer, ensure_ascii=False), flush=True)


main()
