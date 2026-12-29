<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\{OrderService, Mailer as Post};
use Illuminate\Http\Request;

require_once __DIR__ . '/../helpers.php';

const MAX_ITEMS = 50;
define('SHOP_NAME', 'Acme');

/** Sifariş ünvanları */
class OrderController extends Controller implements Auditable
{
    use LogsActivity;

    public const TOPIC = 'orders.created';
    protected $table = 'orders';
    private ?Order $last = null;

    public function __construct(private OrderService $service, private readonly Post $mailer)
    {
    }

    #[Route('/orders/{id}', methods: ['GET'])]
    public function show(Request $request, int $id = 1): array
    {
        $order = $this->service->find($id);
        if (!$order) {
            throw new NotFoundException("Order $id not found: {$request->path}");
        }
        foreach ($order->items as $item) {
            $item->reserve(MAX_ITEMS);
        }
        $this->mailer->send('order.seen', ['order_id' => $order->id]);
        $sql = <<<SQL
            SELECT id, total FROM orders WHERE id = $id
        SQL;
        $rows = DB::select($sql);
        $total = $rows[0]['total'];
        self::log(static::class);
        return ['id' => $order->id, 'total' => format_money($total)];
    }

    private static function log(string ...$parts): void
    {
        echo implode(', ', array_map(fn($p) => trim($p), $parts)); // $this->saxta()
    }
}

function format_money(float $v, string $cur = 'AZN'): string
{
    return number_format($v, 2) . ' ' . $cur;
}
