-- Ensure every stored game configuration has the fields required by the
-- runtime. Existing orders/gifts remain immutable apart from these defaults.
UPDATE templates
SET default_config = json_set(
  CASE WHEN json_valid(default_config) THEN default_config ELSE '{}' END,
  '$.difficulty', COALESCE(json_extract(default_config, '$.difficulty'), 'easy'),
  '$.gameType', COALESCE(json_extract(default_config, '$.gameType'), game_type)
)
WHERE json_valid(default_config);

UPDATE orders
SET personalization = json_set(
  CASE WHEN json_valid(personalization) THEN personalization ELSE '{}' END,
  '$.difficulty', COALESCE(json_extract(personalization, '$.difficulty'), 'easy'),
  '$.gameType', COALESCE(json_extract(personalization, '$.gameType'),
    (SELECT game_type FROM templates WHERE templates.id = orders.template_id))
)
WHERE json_valid(personalization);

UPDATE gifts
SET config = json_set(
  CASE WHEN json_valid(config) THEN config ELSE '{}' END,
  '$.difficulty', COALESCE(json_extract(config, '$.difficulty'), 'easy'),
  '$.gameType', COALESCE(json_extract(config, '$.gameType'),
    (SELECT t.game_type FROM templates t JOIN orders o ON o.template_id = t.id WHERE o.id = gifts.order_id))
)
WHERE json_valid(config);

UPDATE order_items
SET personalization = json_set(
  CASE WHEN json_valid(personalization) THEN personalization ELSE '{}' END,
  '$.difficulty', COALESCE(json_extract(personalization, '$.difficulty'), 'easy'),
  '$.gameType', COALESCE(json_extract(personalization, '$.gameType'),
    (SELECT game_type FROM templates WHERE templates.id = order_items.template_id))
)
WHERE json_valid(personalization);
