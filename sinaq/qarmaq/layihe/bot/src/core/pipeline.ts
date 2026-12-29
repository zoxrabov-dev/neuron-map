import type { Context, Middleware, Next } from './types.ts';

export type Final = (ctx: Context) => Promise<void>;

// Orta qatları bir zəncirə yığır: birinci verilən ən bayırdadır
export function compose(layers: Middleware[], final: Final): (ctx: Context) => Promise<void> {
  return (ctx) => {
    let reached = -1;
    const dispatch = async (index: number): Promise<void> => {
      if (index <= reached) throw new Error('next() iki dəfə çağırılıb');
      reached = index;
      const layer = layers[index];
      if (!layer) return final(ctx);
      const next: Next = () => dispatch(index + 1);
      await layer(ctx, next);
    };
    return dispatch(0);
  };
}
