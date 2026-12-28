import { BotError, type Context } from '../core/types.ts';
import { normalize } from '../util/text.ts';

export interface Command {
  name: string;
  aliases: string[];
  group: string;
  hidden?: boolean;
  run(ctx: Context, args: string): Promise<void> | void;
}

export interface Resolved {
  command: Command;
  args: string;
}

export class CommandRegistry {
  #byWord = new Map<string, Command>();
  #commands: Command[] = [];

  register(command: Command): this {
    for (const word of [command.name, ...command.aliases]) {
      const key = normalize(word);
      if (this.#byWord.has(key)) throw new Error(`əmr sözü tutulub: ${word}`);
      this.#byWord.set(key, command);
    }
    this.#commands.push(command);
    return this;
  }

  resolve(text: string): Resolved | null {
    const m = /^\/(\S+)\s*([\s\S]*)$/.exec(text.trim());
    if (!m) return null;
    const command = this.#byWord.get(normalize(m[1]));
    return command ? { command, args: m[2].trim() } : null;
  }

  list(group?: string): Command[] {
    return this.#commands.filter((c) => !c.hidden && (!group || c.group === group));
  }

  get groups(): string[] {
    return [...new Set(this.#commands.map((c) => c.group))];
  }
}

// «2» — son göstərilən siyahının ikinci sətri; «n_14» — birbaşa ad
export function resolveRef(ctx: Context, ref: string): string {
  const word = ref.trim().replace(/^#/, '');
  if (/^\d+$/.test(word)) {
    const id = ctx.session.lastList[Number(word) - 1];
    if (!id) throw new BotError('bad_ref', { ref: word });
    return id;
  }
  if (!word) throw new BotError('need_ref');
  return word;
}
