import type { EventBus } from '../core/bus.ts';
import type { JsonStore } from '../store/json-store.ts';
import { tokenize } from '../util/text.ts';

export interface Hit {
  id: string;
  kind: string;
  text: string;
  score: number;
}

interface Doc {
  id: string;
  userId: string;
  kind: string;
  text: string;
  words: Map<string, number>;
}

const SOURCES: Array<[table: string, kind: string, field: string]> = [
  ['notes', 'note', 'text'],
  ['reminders', 'reminder', 'text'],
  ['expenses', 'expense', 'memo'],
];

export class SearchIndex {
  #docs = new Map<string, Doc>();

  attach(bus: EventBus): void {
    const add = (payload: any, event: { name: string }) => {
      const kind = event.name.split('.')[0];
      this.put(payload.id, payload.userId, kind, payload.text ?? '');
    };
    for (const kind of ['note', 'reminder', 'expense']) {
      bus.on(`${kind}.added`, add, { priority: 5 });
      bus.on(`${kind}.changed`, add, { priority: 5 });
      bus.on(`${kind}.removed`, (p: any) => void this.#docs.delete(p.id), { priority: 5 });
    }
  }

  // Bot açılanda bazadan təzədən qurulur
  rebuild(store: JsonStore): number {
    this.#docs.clear();
    for (const [table, kind, field] of SOURCES) {
      for (const row of store.find(table, (r) => r.status !== 'cancelled')) {
        this.put(row.id, row.userId, kind, row[field] ?? '');
      }
    }
    return this.#docs.size;
  }

  put(id: string, userId: string, kind: string, text: string): void {
    const words = new Map<string, number>();
    for (const word of tokenize(text)) words.set(word, (words.get(word) ?? 0) + 1);
    this.#docs.set(id, { id, userId, kind, text, words });
  }

  query(userId: string, text: string, limit = 5): Hit[] {
    const wanted = tokenize(text);
    if (!wanted.length) return [];
    const hits: Hit[] = [];
    for (const doc of this.#docs.values()) {
      if (doc.userId !== userId) continue;
      const score = this.#score(doc, wanted);
      if (score <= 0) continue;
      hits.push({ id: doc.id, kind: doc.kind, text: doc.text, score });
      if (hits.length === limit) break;
    }
    return hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  }

  // Tam söz 2 xal, sözün əvvəli 1 xal (axtarılan ən azı 3 hərfdirsə)
  #score(doc: Doc, wanted: string[]): number {
    let score = 0;
    for (const word of wanted) {
      const exact = doc.words.get(word);
      if (exact) {
        score += 2 * exact;
        continue;
      }
      if (word.length < 3) continue;
      for (const [have] of doc.words) if (have.startsWith(word)) score += 1;
    }
    return score;
  }
}
