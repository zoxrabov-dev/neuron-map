const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function compile(pattern) {
  const names = [];
  const source = pattern
    .split('/')
    .map((part) => part.replace(/:(\w+)|([^:]+)/g, (_, name, plain) => {
      if (!name) return escapeRegex(plain);
      names.push(name);
      return '([^/]+?)';
    }))
    .join('/');
  return { regex: new RegExp(`^${source}$`), names };
}

export class Router {
  // Hər üsulun öz siyahısı: artıq müqayisə olmur
  #byMethod = new Map();

  add(method, pattern, handler, options = {}) {
    if (!this.#byMethod.has(method)) this.#byMethod.set(method, []);
    this.#byMethod.get(method).push({ pattern, handler, options, ...compile(pattern) });
    return this;
  }

  get(pattern, handler, options) {
    return this.add('GET', pattern, handler, options);
  }

  post(pattern, handler, options) {
    return this.add('POST', pattern, handler, options);
  }

  // Tapılmayanda { status: 404 }, ünvan var, üsul uyğun deyilsə { status: 405 }
  match(method, path) {
    const routes = this.#byMethod.get(method);
    if (!routes) return { status: 405 };
    for (const route of routes) {
      const found = route.regex.exec(path);
      if (!found) continue;
      const params = {};
      route.names.forEach((name, i) => {
        params[name] = decodeURIComponent(found[i + 1]);
      });
      return { status: 200, handler: route.handler, options: route.options, params };
    }
    return { status: 404 };
  }
}
