// Günün hesabatı: bir sətir — bir plan, sahələr «;» ilə ayrılır.
export function hesabatYaz(planlar) {
  return planlar.map((p) => [p.kim, p.cem, p.setirler.length].join(';')).join('\n');
}

export function hesabatOxu(metn) {
  return metn.split('\n').filter(Boolean).map((setir) => {
    const [kim, cem, say] = setir.split(';');
    return { kim, cem: Number(cem), say: Number(say) };
  });
}
