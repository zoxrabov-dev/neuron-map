import type { Services } from '../app.ts';
import { truncate } from '../util/text.ts';
import { resolveRef, type CommandRegistry } from './registry.ts';

const LINE = 60;

export function noteCommands(registry: CommandRegistry, { notes, tools }: Services): void {
  registry.register({
    name: 'note',
    aliases: ['qeyd', 'заметка'],
    group: 'notes',
    async run(ctx, args) {
      const result = await tools.invoke(ctx, 'note.add', { text: args });
      if (result.status === 'done') ctx.reply(ctx.t('note.saved', { id: result.data.id }));
    },
  });

  registry.register({
    name: 'notes',
    aliases: ['qeydlər', 'заметки'],
    group: 'notes',
    run(ctx, args) {
      const tag = args.replace(/^#/, '');
      const rows = notes.list(ctx.userId, tag || undefined);
      ctx.session.lastList = rows.map((n) => n.id);
      if (!rows.length) return ctx.reply(ctx.t('note.none'));
      const lines = rows.map((n, i) => `${i + 1}. ${n.pinned ? '* ' : ''}${truncate(n.text, LINE)}`);
      ctx.reply([ctx.plural('note.count', rows.length), ...lines].join('\n'));
    },
  });

  registry.register({
    name: 'pin',
    aliases: ['sancaq', 'закрепить'],
    group: 'notes',
    run(ctx, args) {
      const pinned = notes.pin(ctx.userId, resolveRef(ctx, args));
      ctx.reply(ctx.t(pinned ? 'note.pinned' : 'note.unpinned'));
    },
  });

  registry.register({
    name: 'show',
    aliases: ['göstər', 'покажи'],
    group: 'notes',
    run(ctx, args) {
      ctx.reply(notes.get(ctx.userId, resolveRef(ctx, args)).text);
    },
  });

  registry.register({
    name: 'edit',
    aliases: ['düzəlt', 'исправь'],
    group: 'notes',
    async run(ctx, args) {
      const [ref, ...words] = args.split(/\s+/);
      const note = await notes.edit(ctx.userId, resolveRef(ctx, ref), words.join(' '));
      ctx.reply(ctx.t('note.saved', { id: note.id }));
    },
  });
}
