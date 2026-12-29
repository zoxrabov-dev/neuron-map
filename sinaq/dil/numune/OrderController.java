package com.acme.shop.web;

import com.acme.shop.model.Order;
import com.acme.shop.service.OrderService;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import static com.acme.shop.util.Money.round;

/**
 * Sifariş ünvanları.
 */
@RestController
@RequestMapping("/api/orders")
public class OrderController extends BaseController implements Auditable {
    private static final String TOPIC = "orders.created";
    private final OrderService service;
    private int retries = 3, limit;

    public OrderController(OrderService service) {
        this.service = service;
    }

    // hamısını qaytarır
    @GetMapping("/{id}")
    public ResponseEntity<Order> get(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean full) {
        Order order = service.findById(id);
        if (order == null) {
            throw new NotFoundException("order " + id);
        }
        order.setStatus(Status.SEEN);
        return ResponseEntity.ok(order);
    }

    @PostMapping("/create")
    public Order create(@RequestBody Order body) throws ValidationException {
        validate(body);
        List<Order> all = service.findAll();
        for (Order o : all) {
            total += o.getTotal();
        }
        all.stream().map(o -> o.getTotal()).forEach(this::log);
        executor.submit(() -> service.save(body, retries));
        String sql = """
            SELECT id, total
            FROM orders
            WHERE status = 'open'
            """;
        jdbc.query(sql, new RowMapper<Order>() {
            @Override
            public Order mapRow(ResultSet rs, int n) {
                return build(rs.getLong("order_id"));
            }
        });
        return service.save(body, limit);
    }

    private void validate(Order body) {
        if (body.total < 0) throw new IllegalArgumentException("Məbləğ mənfidir");
    }

    abstract double tax(Order o);

    enum Status {
        SEEN("s"), PAID("p");
        private final String code;
        Status(String code) { this.code = code; }
    }
}

record Line(String sku, int qty) {
    double price() { return PriceBook.lookup(sku) * qty; }
}

interface Auditable {
    void audit(String event, Object... args);
}
