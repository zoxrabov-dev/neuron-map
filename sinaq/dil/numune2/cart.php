<?php
declare(strict_types=1);

namespace Shop;

use Shop\Contracts\Priced;
use function Shop\Helpers\round_price;

abstract class Cart implements \Countable
{
    private array $items = [];
    public static int $created = 0;

    public static function make(array $rows): static
    {
        $cart = new static();
        foreach ($rows as ['sku' => $sku, 'qty' => $qty]) {
            $cart->add($sku, $qty);
        }
        self::$created++;
        return $cart;
    }

    public function add(string $sku, int $qty = 1): void
    {
        if (isset($this->items[$sku])) {
            $this->items[$sku]['qty'] += $qty;
            return;
        }
        $this->items[$sku] = ['qty' => $qty, 'price' => PriceList::instance()->lookup($sku)];
        event('cart.item_added', $sku);
    }

    public function total(): float
    {
        $sum = 0.0;
        foreach ($this->items as $sku => $row) {
            $sum += $row['price'] * $row['qty'];
        }
        return round_price($sum);
    }

    abstract protected function currency(): string;

    public function count(): int { return count($this->items); }
}

interface Shippable { public function weight(): int; }

trait HasCoupon
{
    protected ?string $coupon = null;
    public function applyCoupon(string $code): bool
    {
        $ok = match (true) {
            str_starts_with($code, 'VIP') => $this->validateVip($code),
            default => false,
        };
        return $ok;
    }
}

add_action('init', function () {
    register_cart(Cart::make([]));
});
