
-- Group restaurant orders belonging to one customer checkout.
ALTER TABLE orders
ADD COLUMN checkout_id uuid;

-- Track whether this checkout received its 5th-order free delivery benefit.
ALTER TABLE orders
ADD COLUMN free_delivery_reward boolean NOT NULL DEFAULT false;

-- Existing orders are treated as individual historical checkouts.
UPDATE orders
SET checkout_id = id
WHERE checkout_id IS NULL;

ALTER TABLE orders
ALTER COLUMN checkout_id SET NOT NULL;

-- Efficient customer checkout history and reward calculations.
CREATE INDEX IF NOT EXISTS orders_customer_checkout_idx
ON orders (customer_id, checkout_id);

CREATE INDEX IF NOT EXISTS orders_customer_reward_idx
ON orders (customer_id, free_delivery_reward, status);
