import { vaxt } from './vaxt.js';

export function qurBildiris({ hadise, gonder }) {
  hadise.dinle('plan.hazir', (plan) => {
    gonder(plan.kim, `Planınız hazırdır: ${vaxt(plan.cem)}`);
  });
}
