import { normalize } from '../util/text.ts';

export interface ModelRequest {
  system: string;
  user: string;
}

export interface ModelReply {
  text: string;
  tokens: { input: number; output: number };
}

export interface Model {
  name: string;
  complete(request: ModelRequest): Promise<ModelReply>;
}

interface Step {
  tool: string;
  args: Record<string, unknown>;
}

interface Rule {
  when: RegExp;
  plan(m: RegExpExecArray, raw: string): { steps: Step[]; say: string };
}

const tail = (raw: string, words: number): string => raw.trim().split(/\s+/).slice(words).join(' ');

// Əsl model əvəzinə: cümlədən hazır plan çıxarır, cavabı model kimi mətnlə qaytarır
const RULES: Rule[] = [
  {
    when: /^(yadda saxla|запомни|remember) (.+) (ve sancaqla|и закрепи|and pin it)$/,
    plan: (m, raw) => ({
      steps: [
        { tool: 'note.add', args: { text: tail(raw, m[1].split(' ').length).split(' ').slice(0, -m[3].split(' ').length).join(' ') } },
        { tool: 'note.pin', args: { id: '$1.id' } },
      ],
      say: 'plan.pinned',
    }),
  },
  {
    when: /^(yadda saxla|запомни|remember)(?= )/,
    plan: (m, raw) => ({
      steps: [{ tool: 'note.add', args: { text: tail(raw, m[1].split(' ').length) } }],
      say: 'plan.saved',
    }),
  },
  {
    when: /^(mene xatirlat|напомни мне|remind me)(?= )/,
    plan: (_, raw) => ({
      steps: [{ tool: 'reminder.create', args: { when: tail(raw, 2) } }],
      say: 'plan.reminder',
    }),
  },
  {
    when: /(ne qeder xercle|сколько .*потратил|how much .*spen[dt])/,
    plan: () => ({ steps: [{ tool: 'expense.sum', args: {} }], say: 'plan.spent' }),
  },
  {
    when: /^(tap|найди|find) (.+?)( ve qeyd ele| и запиши| and save it)$/,
    plan: (m) => ({
      steps: [
        { tool: 'search.all', args: { query: m[2], limit: 1 } },
        { tool: 'note.add', args: { text: '$1.first' } },
      ],
      say: 'plan.saved',
    }),
  },
  {
    when: /^(her seyi sil|удали все|delete everything)$/,
    plan: () => ({ steps: [{ tool: 'data.wipe', args: {} }], say: 'plan.wiped' }),
  },
];

const countTokens = (text: string): number => Math.ceil(text.length / 4);

export class FakeModel implements Model {
  name = 'saxta-1';
  calls = 0;

  async complete({ system, user }: ModelRequest): Promise<ModelReply> {
    this.calls += 1;
    const clean = normalize(user);
    let text = 'Bunu necə edəcəyimi bilmirəm.';
    for (const rule of RULES) {
      const m = rule.when.exec(clean);
      if (!m) continue;
      text = 'Plan hazırdır:\n```json\n' + JSON.stringify(rule.plan(m, user)) + '\n```';
      break;
    }
    return { text, tokens: { input: countTokens(system + user), output: countTokens(text) } };
  }
}
