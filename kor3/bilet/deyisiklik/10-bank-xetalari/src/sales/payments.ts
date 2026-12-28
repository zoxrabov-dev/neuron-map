import type { Clock } from '../lib/util.ts';

export interface ChargeRequest {
  token: string;
  amountCents: number;
  reference: string;
}

export interface ChargeResult {
  id: string;
  status: 'succeeded' | 'declined';
  reason?: string;
}

interface Payment extends ChargeRequest {
  id: string;
  status: ChargeResult['status'];
  refundedCents: number;
  at: string;
}

export class PaymentError extends Error {}

const DECLINED: Record<string, string> = {
  tok_declined: 'kartda vəsait yoxdur',
  tok_expired: 'kartın vaxtı bitib',
};

// Bankı əvəz edən yaddaş içi ödəniş xidməti.
export function createFakeGateway(clock: Clock) {
  const payments = new Map<string, Payment>();

  function charge(request: ChargeRequest): ChargeResult {
    if (request.amountCents <= 0) throw new PaymentError('Məbləğ müsbət olmalıdır');
    if (request.token === 'tok_timeout') throw new PaymentError('Bank vaxtında cavab vermədi');
    // Alınmayan ödənişin hamısı eyni yolla, istisna ilə bildirilir.
    const reason = DECLINED[request.token];
    if (reason) throw new PaymentError(reason);
    const payment: Payment = {
      ...request,
      id: `pay_${payments.size + 1}`,
      status: 'succeeded',
      refundedCents: 0,
      at: clock.now().toISOString(),
    };
    payments.set(payment.id, payment);
    return { id: payment.id, status: payment.status };
  }

  function refund(id: string, amountCents: number): number {
    const payment = payments.get(id);
    if (!payment || payment.status !== 'succeeded') throw new PaymentError(`Ödəniş tapılmadı: ${id}`);
    if (payment.refundedCents + amountCents > payment.amountCents) {
      throw new PaymentError('Ödəniləndən çox qaytarmaq olmaz');
    }
    payment.refundedCents += amountCents;
    return payment.refundedCents;
  }

  // Bankın öz hesabatı: alınan və qaytarılan pul.
  function balance(): number {
    let total = 0;
    for (const payment of payments.values()) {
      if (payment.status === 'succeeded') total += payment.amountCents - payment.refundedCents;
    }
    return total;
  }

  return { charge, refund, balance };
}

export type PaymentGateway = ReturnType<typeof createFakeGateway>;
