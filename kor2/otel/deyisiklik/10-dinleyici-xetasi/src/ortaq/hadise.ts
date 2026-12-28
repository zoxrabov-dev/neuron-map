type Dinleyici = (veri: any, ad: string) => void;

// Modullar bir-birini birbaşa çağırmır: biri hadisə yayır, istəyən dinləyir.
export class Hadiseler {
  #dinleyiciler = new Map<string, Dinleyici[]>();

  // '*' bütün hadisələri dinləyir.
  dinle(ad: string, fn: Dinleyici): () => void {
    const siyahi = this.#dinleyiciler.get(ad) ?? [];
    siyahi.push(fn);
    this.#dinleyiciler.set(ad, siyahi);
    return () => {
      const yer = siyahi.indexOf(fn);
      if (yer >= 0) siyahi.splice(yer, 1);
    };
  }

  // Bir dinləyicinin xətası o birilərini dayandırmır, jurnala yazılır.
  yay(ad: string, veri: object = {}): void {
    const oz = this.#dinleyiciler.get(ad) ?? [];
    const hamisi = this.#dinleyiciler.get('*') ?? [];
    for (const fn of [...oz, ...hamisi]) {
      try {
        fn(veri, ad);
      } catch (xeta) {
        console.error(`[${ad}] dinləyici xətası:`, xeta);
      }
    }
  }
}
