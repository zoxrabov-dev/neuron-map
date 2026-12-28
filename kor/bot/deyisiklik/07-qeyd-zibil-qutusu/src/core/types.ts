import type { EventBus } from './bus.ts';
import type { JsonStore } from '../store/json-store.ts';

export type Lang = 'az' | 'ru' | 'en';
export type Risk = 'safe' | 'ask' | 'danger';
export type Repeat = 'none' | 'daily' | 'weekly';

export interface Row {
  id: string;
  [field: string]: any;
}

export interface Note extends Row {
  userId: string;
  text: string;
  tags: string[];
  pinned: boolean;
  deletedAt?: string;
  createdAt: string;
}

export interface Reminder extends Row {
  userId: string;
  text: string;
  dueAt: string;
  repeat: Repeat;
  status: 'waiting' | 'sent' | 'cancelled';
}

export interface Expense extends Row {
  userId: string;
  amount: number;
  currency: string;
  category: string;
  memo: string;
  day: string;
}

export interface PendingAction {
  tool: string;
  args: Record<string, unknown>;
  expiresAt: number;
}

export interface Session extends Row {
  lang: Lang | null;
  role: 'user' | 'admin' | 'guest';
  pending: PendingAction | null;
  lastList: string[];
  lastSeen: string;
}

export interface Message {
  userId: string;
  text: string;
  lang?: Lang;
}

export type Translate = (key: string, params?: Record<string, unknown>) => string;

export interface Context {
  userId: string;
  text: string;
  now: Date;
  session: Session;
  lang: Lang;
  t: Translate;
  plural: (key: string, n: number, params?: Record<string, unknown>) => string;
  replies: string[];
  reply(text: string): void;
  meta: Record<string, unknown>;
}

export type Next = () => Promise<void>;
export type Middleware = (ctx: Context, next: Next) => Promise<void>;
export type Clock = () => Date;

export interface ServiceDeps {
  store: JsonStore;
  bus: EventBus;
  clock: Clock;
}

// İstifadəçiyə göstərilən xəta: mətni dil faylından götürülür
export class BotError extends Error {
  code: string;
  details: Record<string, unknown>;

  constructor(code: string, details: Record<string, unknown> = {}) {
    super(code);
    this.name = 'BotError';
    this.code = code;
    this.details = details;
  }
}
