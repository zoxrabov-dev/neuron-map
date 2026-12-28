import { BotError, type Note, type ServiceDeps } from '../core/types.ts';
import { nextId } from '../store/schema.ts';
import { toStamp } from '../util/dates.ts';
import { extractTags, normalize } from '../util/text.ts';

export type NoteService = ReturnType<typeof createNotes>;

export function createNotes({ store, bus, clock }: ServiceDeps) {
  function own(userId: string, id: string): Note {
    const note = store.get<Note>('notes', id);
    if (!note || note.userId !== userId || note.deletedAt) throw new BotError('not_found', { id });
    return note;
  }

  return {
    async add(userId: string, text: string): Promise<Note> {
      const clean = text.trim();
      if (!clean) throw new BotError('empty_text');
      const note: Note = {
        id: nextId(store, 'notes'),
        userId,
        text: clean,
        tags: extractTags(clean),
        pinned: false,
        createdAt: toStamp(clock()),
      };
      store.insert('notes', note);
      await bus.emit('note.added', { id: note.id, userId, text: note.text, tags: note.tags });
      return note;
    },

    get: own,

    // Sancaqlılar yuxarıda, qalanı təzədən köhnəyə
    list(userId: string, tag?: string): Note[] {
      const rows = store.find<Note>('notes', { userId }).reverse();
      const wanted = tag ? normalize(tag) : null;
      return rows
        .filter((n) => !n.deletedAt)
        .filter((n) => !wanted || n.tags.includes(wanted))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned));
    },

    async edit(userId: string, id: string, text: string): Promise<Note> {
      own(userId, id);
      const note = store.update<Note>('notes', id, { text: text.trim(), tags: extractTags(text) })!;
      await bus.emit('note.changed', { id, userId, text: note.text, tags: note.tags });
      return note;
    },

    pin(userId: string, id: string): boolean {
      const note = own(userId, id);
      store.update<Note>('notes', id, { pinned: !note.pinned });
      return !note.pinned;
    },

    async remove(userId: string, id: string): Promise<Note> {
      const note = own(userId, id);
      // sətir qalır ki, sonra bərpa etmək mümkün olsun
      store.update<Note>('notes', id, { deletedAt: toStamp(clock()) });
      await bus.emit('note.removed', { id, userId });
      return note;
    },
  };
}
