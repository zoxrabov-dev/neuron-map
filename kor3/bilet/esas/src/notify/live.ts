import type { EventBus } from '../core/bus.ts';
import type { Settings } from '../core/settings.ts';
import { toJson } from '../lib/util.ts';

export type Write = (chunk: string) => void;

interface Message {
  id: number;
  channel: string;
  eventId: string;
  data: Record<string, unknown>;
}

// Server-Sent Events: şindəki hadisələri açıq brauzerlərə ötürür.
export function createLiveHub(bus: EventBus, settings: Settings) {
  const clients = new Set<{ eventId: string; write: Write }>();
  const recent: Message[] = [];
  const keep = settings.get<number>('live.keep');
  let lastId = 0;

  function frame({ id, channel, data }: Message): string {
    return `id: ${id}\nevent: ${channel}\ndata: ${toJson(data)}\n\n`;
  }

  function publish(channel: string, eventId: string, data: Record<string, unknown>): void {
    lastId += 1;
    const message = { id: lastId, channel, eventId, data };
    recent.push(message);
    if (recent.length > keep) recent.shift();
    for (const client of clients) {
      if (client.eventId === eventId) client.write(frame(message));
    }
  }

  // Bağlantı qırılıb qayıdanda brauzer son nömrəni deyir, buraxdıqları təkrar göndərilir.
  function connect(eventId: string, write: Write, afterId?: number): () => void {
    const client = { eventId, write };
    clients.add(client);
    write(': salam\n\n');
    if (afterId !== undefined) {
      for (const message of recent) {
        if (message.eventId === eventId && message.id > afterId) write(frame(message));
      }
    }
    return () => clients.delete(client);
  }

  for (const [name, channel] of Object.entries(settings.get<Record<string, string>>('live.channels'))) {
    const kind = name.split('.')[1];
    bus.on(name, ({ eventId, ...data }) => publish(channel, eventId, { kind, ...data }));
  }

  return { connect, publish, size: () => clients.size };
}

export type LiveHub = ReturnType<typeof createLiveHub>;
