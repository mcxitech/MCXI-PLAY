-- Standardize all template prices to $30 MXN (3000 centavos)
UPDATE templates SET price_mxn = 3000, updated_at = '2026-12-04T00:00:00Z';
