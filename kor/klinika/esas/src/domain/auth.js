import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { AppError } from '../core/errors.js';

export const SESSION_COOKIE = 'klinika_sid';

const COST = { N: 1024, r: 8, p: 1 };
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60 * 1000;

export function hashPassword(password, salt = randomBytes(12).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 32, COST).toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const given = scryptSync(password, salt, 32, COST);
  return timingSafeEqual(given, Buffer.from(hash, 'hex'));
}

export function createAuth({ repos, roles, config, clock, secret }) {
  const fails = new Map();
  const sign = (text) => createHmac('sha256', secret).update(text).digest('hex');

  function can(user, action) {
    const rules = roles[user?.role] || [];
    return rules.some((rule) => {
      if (rule === '*' || rule === action) return true;
      return rule.endsWith('.*') && action.startsWith(rule.slice(0, -1));
    });
  }

  function login(name, password) {
    const key = String(name ?? '').trim().toLowerCase();
    const now = clock().getTime();
    const record = fails.get(key);
    if (record && record.count >= MAX_FAILS && now - record.at < LOCK_MS) throw new AppError('login_locked', 429);
    const user = repos.users.first({ login: key, active: true });
    if (!user || !verifyPassword(String(password ?? ''), user.passwordHash)) {
      fails.set(key, { count: (record?.count || 0) + 1, at: now });
      throw new AppError('login_failed', 401);
    }
    fails.delete(key);
    return user;
  }

  function issue(user) {
    const until = clock().getTime() + config.sessionHours * 3600 * 1000;
    const body = `${user.id}.${until}`;
    return `${body}.${sign(body)}`;
  }

  function userFrom(token) {
    const [id, until, mark] = String(token ?? '').split('.');
    if (!mark || sign(`${id}.${until}`) !== mark) return null;
    if (Number(until) < clock().getTime()) return null;
    const user = repos.users.get(Number(id));
    return user?.active ? user : null;
  }

  return {
    can,
    login,
    issue,
    userFrom,
    check(user, action) {
      if (!user) throw new AppError('auth_required', 401);
      if (!can(user, action)) throw new AppError('forbidden', 403, { action });
    },
  };
}
