-- Products table
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  price NUMERIC(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backfill columns on existing deployments
ALTER TABLE products ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE products
SET
  created_at = COALESCE(created_at, NOW() - (id * INTERVAL '1 second')),
  updated_at = COALESCE(updated_at, created_at)
WHERE created_at IS NULL OR updated_at IS NULL;

ALTER TABLE products ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE products ALTER COLUMN updated_at SET NOT NULL;

-- Auto-bump updated_at on row changes
CREATE OR REPLACE FUNCTION set_products_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_updated_at ON products;
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE PROCEDURE set_products_updated_at();

-- Indexes for fast keyset pagination
CREATE INDEX IF NOT EXISTS idx_products_updated_at_id_desc
  ON products (updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_products_updated_at_id_asc
  ON products (updated_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_products_category_updated_at_id
  ON products (category, updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_products_price_id_asc
  ON products (price ASC, id DESC);

CREATE INDEX IF NOT EXISTS idx_products_price_id_desc
  ON products (price DESC, id DESC);
