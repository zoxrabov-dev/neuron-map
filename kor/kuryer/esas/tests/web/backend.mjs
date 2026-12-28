// server_pipe.py prosesini fetch kimi göstərir.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

export function startBackend() {
  const script = fileURLToPath(new URL("./server_pipe.py", import.meta.url));
  const child = spawn(process.env.PYTHON ?? "python", ["-X", "utf8", "-B", script], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  const waiting = [];
  let closed = false;
  createInterface({ input: child.stdout }).on("line", (line) => waiting.shift().resolve(JSON.parse(line)));
  child.on("exit", () => {
    closed = true;
    waiting.splice(0).forEach((w) => w.reject(new Error("arxa tərəf dayandı")));
  });

  const ask = (message) => new Promise((resolve, reject) => {
    if (closed) return reject(new Error("arxa tərəf dayandı"));
    waiting.push({ resolve, reject });
    child.stdin.write(JSON.stringify(message) + "\n");
  });

  return {
    at: (now) => ask({ now }),
    reset: () => ask({ reset: true }),
    stop: () => child.stdin.end(),
    async fetch(path, { method = "GET", headers = {}, body } = {}) {
      const answer = await ask({ method, path, headers, body });
      return {
        ok: answer.status < 400,
        status: answer.status,
        headers: { get: (name) => (name === "Content-Type" ? answer.type : null) },
        json: async () => JSON.parse(answer.body),
        text: async () => answer.body,
      };
    },
  };
}
