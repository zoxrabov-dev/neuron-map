ALTER TABLE payments RENAME COLUMN receipt TO receipt_no;
CREATE UNIQUE INDEX payments_receipt_no ON payments (receipt_no);
