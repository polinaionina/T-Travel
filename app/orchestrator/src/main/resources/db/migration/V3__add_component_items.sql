ALTER TABLE order_component
    ADD COLUMN IF NOT EXISTS items JSONB;
