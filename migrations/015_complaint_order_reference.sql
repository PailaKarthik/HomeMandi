-- Allow customers to optionally link a complaint to a specific order.
ALTER TABLE complaints
ADD COLUMN IF NOT EXISTS order_id uuid
REFERENCES orders(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS complaints_order_idx
ON complaints (order_id)
WHERE order_id IS NOT NULL;
