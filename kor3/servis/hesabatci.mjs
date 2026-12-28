// node:test üçün hesabatçı: hər hal bir JSON sətri { fayl, ad, dusdu }
export default async function* hesabatci(hadiseler) {
  const yollar = new Map();
  for await (const { type, data } of hadiseler) {
    const yol = yollar.get(data?.file) ?? [];
    if (type === 'test:start') {
      yol.length = data.nesting;
      yol[data.nesting] = data.name;
      yollar.set(data.file, yol);
    }
    if ((type === 'test:pass' || type === 'test:fail') && data.details?.type !== 'suite') {
      const ad = [...yol.slice(0, data.nesting), data.name].join(' › ');
      yield `${JSON.stringify({ fayl: data.file, ad, dusdu: type === 'test:fail', sebeb: data.details?.error?.cause?.message?.split('\n')[0] })}\n`;
    }
  }
}
