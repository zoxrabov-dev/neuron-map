-- Nümunə baza
CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE, -- poçt
  "fullName" VARCHAR(80) DEFAULT 'a, b'
);

-- sifarişlər
CREATE TABLE public.orders (
  id BIGSERIAL PRIMARY KEY,
  customer_id INT REFERENCES customers(id) ON DELETE CASCADE,
  total NUMERIC(10,2) CHECK (total >= 0),
  status TEXT DEFAULT 'open;closed',
  CONSTRAINT uq UNIQUE (customer_id, status),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE UNIQUE INDEX idx_orders ON orders (status, total);

CREATE VIEW open_orders AS
SELECT o.id, o.total, c.email FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.status = 'open';

/* cəmi hesablayır */
CREATE OR REPLACE FUNCTION order_sum(cid INT, extra NUMERIC DEFAULT 0) RETURNS NUMERIC AS $$
DECLARE s NUMERIC;
BEGIN
  SELECT SUM(total) INTO s FROM orders WHERE customer_id = cid;
  INSERT INTO audit_log (event, amount) VALUES ('sum', s);
  RETURN apply_tax(s, extra);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_orders AFTER UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION notify_change();

ALTER TABLE orders ADD COLUMN paid_at TIMESTAMP;

INSERT INTO customers (email) VALUES ('a@b.c');
SELECT order_sum(id) FROM customers;
