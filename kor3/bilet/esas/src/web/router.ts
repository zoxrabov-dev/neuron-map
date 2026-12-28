import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Write } from '../notify/live.ts';

export interface WebRequest {
  method: string;
  path: string;
  query: Record<string, string>;
  headers: Record<string, string>;
  params: Record<string, string>;
  body: any;
  locale: string;
}

export interface WebResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
  stream?: (write: Write) => () => void;
}

export type Handler = (req: WebRequest) => WebResponse | Promise<WebResponse>;
export type Middleware = (req: WebRequest, next: () => Promise<WebResponse>) => WebResponse | Promise<WebResponse>;

interface Route {
  method: string;
  regex: RegExp;
  names: string[];
  handler: Handler;
}

export function json(data: unknown, status = 200): WebResponse {
  return { status, headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(data) };
}

export function html(markup: string, status = 200): WebResponse {
  return { status, headers: { 'content-type': 'text/html; charset=utf-8' }, body: markup };
}

export function createRouter() {
  const routes: Route[] = [];
  const middleware: Middleware[] = [];

  function add(method: string, pattern: string, handler: Handler): void {
    const names: string[] = [];
    const source = pattern.replace(/:(\w+)/g, (_, name) => {
      names.push(name);
      return '([^/]+)';
    });
    routes.push({ method, regex: new RegExp(`^${source}$`), names, handler });
  }

  function use(fn: Middleware): void {
    middleware.push(fn);
  }

  function match(method: string, path: string): { handler: Handler; params: Record<string, string> } | null {
    const clean = path.length > 1 ? path.replace(/\/+$/, '') : path;
    for (const route of routes) {
      if (route.method !== method) continue;
      const found = route.regex.exec(clean);
      if (!found) continue;
      const params: Record<string, string> = {};
      route.names.forEach((name, index) => {
        params[name] = decodeURIComponent(found[index + 1]);
      });
      return { handler: route.handler, params };
    }
    return null;
  }

  async function handle(input: Partial<WebRequest> & { path: string }): Promise<WebResponse> {
    const [path, search = ''] = input.path.split('?');
    const method = (input.method ?? 'GET').toUpperCase();
    const found = match(method, path);
    const req: WebRequest = {
      body: {},
      locale: '',
      ...input,
      method,
      path,
      query: Object.fromEntries(new URLSearchParams(search)),
      headers: input.headers ?? {},
      params: found?.params ?? {},
    };
    const last = async () => (found ? found.handler(req) : json({ error: { code: 'not_found', message: path } }, 404));
    const chain = middleware.reduceRight<() => Promise<WebResponse>>(
      (next, fn) => async () => fn(req, next),
      last,
    );
    return chain();
  }

  return { add, use, match, handle };
}

export type Router = ReturnType<typeof createRouter>;

// node:http serverinə qoşmaq üçün.
export function toNodeListener(router: Router) {
  return async (incoming: IncomingMessage, outgoing: ServerResponse): Promise<void> => {
    const chunks: Buffer[] = [];
    for await (const chunk of incoming) chunks.push(chunk as Buffer);
    const raw = Buffer.concat(chunks).toString('utf8');
    let body: unknown = {};
    try {
      body = raw === '' ? {} : JSON.parse(raw);
    } catch {
      body = null;
    }
    const response = await router.handle({
      method: incoming.method,
      path: incoming.url ?? '/',
      headers: incoming.headers as Record<string, string>,
      body,
    });
    outgoing.writeHead(response.status, response.headers);
    if (!response.stream) {
      outgoing.end(response.body);
      return;
    }
    const stop = response.stream((chunk) => outgoing.write(chunk));
    outgoing.on('close', stop);
  };
}
