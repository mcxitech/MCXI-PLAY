-- New game templates

-- Update existing template price (was 14900 = $149, now 4900 = $49 to match constants)
UPDATE templates SET price_mxn = 4900 WHERE slug = 'atrapa-mi-corazon';

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0002TEMPLATE0002',
  'encuentra-tu-sorpresa',
  'Encuentra tu sorpresa',
  'Un memorama donde volteas cartas para encontrar parejas de símbolos ocultos. Al descubrir todas las parejas, se revela una dedicatoria personalizada. Ideal para cualquier ocasión.',
  4900,
  1,
  'memory-match',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"romantic","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0003TEMPLATE0003',
  'lluvia-de-deseos',
  'Lluvia de deseos',
  'Atrapa estrellas y corazones que caen del cielo mientras esquivas las nubes. Recoge 15 deseos para desbloquear un mensaje especial. Perfecto para cumpleaños y celebraciones.',
  4900,
  1,
  'star-catcher',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#1976d2","secondaryColor":"#00bcd4"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0004TEMPLATE0004',
  'rompe-la-pinata',
  'Rompe la piñata',
  'Toca o haz clic rápidamente para romper una piñata colorida. Con cada golpe se agrieta más hasta que explota en confeti y revela tu dedicatoria. ¡El más divertido para fiestas!',
  3900,
  1,
  'pinata-smash',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#388e3c","secondaryColor":"#cddc39"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0002TPLVER00002',
  '01JBKZ0002TEMPLATE0002',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0003TPLVER00003',
  '01JBKZ0003TEMPLATE0003',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0004TPLVER00004',
  '01JBKZ0004TEMPLATE0004',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);
