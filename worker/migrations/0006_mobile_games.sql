-- Two mobile-exclusive game templates

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0009TEMPLATE0009',
  'laberinto-magico',
  'Laberinto mágico',
  'Inclina tu teléfono para guiar una bola a través de un laberinto y recoger estrellas. Usa el giroscopio de tu celular para moverte. ¡Un juego exclusivo para móvil!',
  3000,
  1,
  'tilt-labyrinth',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-12-04T00:00:00Z',
  '2026-12-04T00:00:00Z'
);

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0010TEMPLATE0010',
  'agita-tu-regalo',
  'Agita tu regalo',
  'Agita tu teléfono para abrir una caja de regalo misteriosa. Mientras más agitas, más se rompe la caja hasta que explota en confeti y revela tu dedicatoria. ¡Usa el acelerómetro de tu celular!',
  3000,
  1,
  'shake-gift',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-12-04T00:00:00Z',
  '2026-12-04T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0009TPLVER00009',
  '01JBKZ0009TEMPLATE0009',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-12-04T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0010TPLVER00010',
  '01JBKZ0010TEMPLATE0010',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-12-04T00:00:00Z'
);
