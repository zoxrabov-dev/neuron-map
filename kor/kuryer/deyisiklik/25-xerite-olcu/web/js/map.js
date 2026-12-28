// Sadə xəritə: koordinat -> piksel, nöqtələr və marşrut.
import { el } from "./util.js";

export function parsePoint(text) {
  const [lat, lng] = text.split(",").map(Number);
  return { lat, lng };
}

export function parseRoute(text) {
  return text.split(";").filter(Boolean).map(parsePoint);
}

const scale = (value, from, to, size) => Math.round(((value - from) / (to - from)) * size);

/** bounds: [cənub, qərb, şimal, şərq] */
export function createProjection({ bounds, width, height }) {
  const [south, west, north, east] = bounds;
  return {
    toPixel({ lat, lng }) {
      return {
        x: scale(lng, west, east, width),
        y: scale(lat, south, north, height),
      };
    },
    toPoint({ x, y }) {
      const lat = north - (y / height) * (north - south);
      const lng = west + (x / width) * (east - west);
      return `${lat.toFixed(5)},${lng.toFixed(5)}`;
    },
  };
}

export function createMap(root, options, onPick = () => {}) {
  const doc = root.ownerDocument;
  const projection = createProjection(options);
  let points = [];
  let route = [];

  function marker(kind, place, label, id) {
    const { x, y } = projection.toPixel(place);
    return el(doc, "span", {
      class: `marker marker-${kind}`,
      title: label,
      data: { kind, id: id ?? "" },
      style: { left: `${x}px`, top: `${y}px` },
    });
  }

  function routeDots() {
    if (route.length < 2) return [];
    const [from, to] = route;
    return Array.from({ length: 9 }, (_, i) => {
      const part = (i + 1) / 10;
      return marker("route", {
        lat: from.lat + (to.lat - from.lat) * part,
        lng: from.lng + (to.lng - from.lng) * part,
      });
    });
  }

  function draw() {
    root.replaceChildren(
      ...routeDots(),
      ...points.map((p) => marker(p.kind, parsePoint(p.point), p.label, p.id)),
    );
  }

  root.addEventListener("click", (event) =>
    onPick(projection.toPoint({ x: event.offsetX, y: event.offsetY })));

  return {
    setPoints(next) {
      points = next;
      draw();
    },
    showRoute(text) {
      route = text ? parseRoute(text) : [];
      draw();
    },
  };
}
