import { AppError } from './core/errors.js';

// İşlər adla yazılır, nə vaxt işləyəcəyi ayar faylındadır
export function createJobs({ config, clock, onError = () => {} }) {
  const jobs = new Map();
  const lastRun = new Map();
  let timer = null;

  function run(name) {
    const job = jobs.get(name);
    if (!job) throw new AppError('unknown_job', 404, { name });
    lastRun.set(name, clock().getTime());
    return job();
  }

  function tick() {
    const now = clock().getTime();
    const results = {};
    for (const { name, everyMinutes } of config.jobs) {
      const last = lastRun.get(name);
      if (last !== undefined && now - last < everyMinutes * 60 * 1000) continue;
      try {
        results[name] = run(name);
      } catch (error) {
        onError(error, name);
        results[name] = null;
      }
    }
    return results;
  }

  return {
    define(name, job) {
      jobs.set(name, job);
    },
    run,
    tick,
    start(everyMs = 60 * 1000) {
      timer = setInterval(tick, everyMs);
      timer.unref();
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
}
