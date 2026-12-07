-- Four more game templates

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0005TEMPLATE0005',
  'serpiente-de-regalos',
  'Serpiente de regalos',
  'Controla una serpiente que crece al recoger regalos. Recoge 15 sin chocar contra las paredes ni tu propia cola para revelar tu dedicatoria. ¡Un clásico reinventado!',
  4900,
  1,
  'gift-snake',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0006TEMPLATE0006',
  'simon-dice',
  'Simón dice',
  'Repite la secuencia de colores y sonidos que se ilumina. Cada ronda añade un paso más. Completa 8 rondas para desbloquear tu mensaje especial. ¡Pon a prueba tu memoria!',
  4900,
  1,
  'simon-says',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0007TEMPLATE0007',
  'rompe-los-bloques',
  'Rompe los bloques',
  'Mueve la paleta para mantener la pelota en juego y destruir todos los bloques de colores. Un Breakout personalizado que revela tu dedicatoria al ganar. ¡Clásico adictivo!',
  4900,
  1,
  'brick-breaker',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"romantic","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO templates (id, slug, name, description, price_mxn, active, game_type, default_config, created_at, updated_at)
VALUES (
  '01JBKZ0008TEMPLATE0008',
  'globos-de-fiesta',
  'Globos de fiesta',
  'Toca los globos de colores antes de que se escapen. Revienta 20 globos para ver tu mensaje personalizado. ¡No dejes que se te escapen demasiados! Perfecto para celebraciones.',
  4900,
  1,
  'balloon-pop',
  '{"recipientName":"Jugador","senderName":"Tu admirador secreto","dedication":"¡Este juego fue hecho especialmente para ti!","theme":"birthday","primaryColor":"#e91e63","secondaryColor":"#9c27b0"}',
  '2026-11-22T00:00:00Z',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0005TPLVER00005',
  '01JBKZ0005TEMPLATE0005',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0006TPLVER00006',
  '01JBKZ0006TEMPLATE0006',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0007TPLVER00007',
  '01JBKZ0007TEMPLATE0007',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);

INSERT OR IGNORE INTO template_versions (id, template_id, version, config_schema, created_at)
VALUES (
  '01JBKZ0008TPLVER00008',
  '01JBKZ0008TEMPLATE0008',
  1,
  '{"type":"object","properties":{"recipientName":{"type":"string","maxLength":30},"senderName":{"type":"string","maxLength":30},"dedication":{"type":"string","maxLength":200},"theme":{"type":"string","enum":["romantic","birthday","friendship"]},"primaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"},"secondaryColor":{"type":"string","pattern":"^#[0-9a-fA-F]{6}$"}},"required":["recipientName","senderName","dedication","theme","primaryColor","secondaryColor"]}',
  '2026-11-22T00:00:00Z'
);
