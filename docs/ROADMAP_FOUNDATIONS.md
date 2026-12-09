# Roadmap de fundamentos de MCXI Play

## Principios de ejecución

- Un integrador mantiene los contratos y evita ediciones simultáneas sobre los mismos archivos.
- Cada fase termina con pruebas y evidencia, no sólo con compilación.
- El servidor decide licencia, precio, vigencia, autorización, recompensas y redención.
- Las experiencias publicadas son snapshots inmutables; editar un borrador no cambia compras existentes.
- Se conserva Cloudflare Workers + D1; R2, Queues, Cron, Durable Objects y Stripe se incorporan sólo cuando una capacidad los justifique.

## Fase 0 — Auditoría y contratos (ahora)

**Salida:** `AUDIT_MCXI_PLAY_2026-12.md`, modelo de amenazas, matriz de requisitos, ADRs y entorno de pruebas reproducible.

- Congelar inventario de rutas, tablas, estados y contratos actuales.
- Corregir documentación que afirma controles no verificables.
- Definir estados: draft, preview, published, suspended, expired, archived, deleting.
- Definir límites operativos y política de datos.

### Bloqueadores que deben resolverse antes de cobrar públicamente

- Elegir un solo camino de exportación y retirar o reparar el otro; hoy hay una ruta activa basada en `download-zip.ts` y otra referencia en `exportGift.ts` con endpoints ausentes.
- Sincronizar `tests/api.test.mjs` con las rutas reales y hacer que el comando de pruebas levante un D1 local reproducible con credenciales efímeras.
- Verificar la cadena de migraciones 0001–0008 sobre una base nueva y una base existente; en particular, no desplegar `/crear-evento` si producción no tiene 0008.
- Corregir o desactivar temporalmente el flujo grupal hasta que la activación genere todos los participantes prometidos.
- Elegir el contrato comercial de ZIP perpetuo frente a licencias con vigencia; las descargas ya entregadas no pueden revocarse.

## Fase 1 — Núcleo de experiencia y publicación (P0)

**Dependencias:** Fase 0.  
**Contrato:** `ExperienceRevision` referencia una `TemplateVersion`, contiene configuración validada, owner, slug opaco, estado y fechas.

- Extraer servicios internos de catálogo, experiencias, licencias y lifecycle.
- Crear snapshots/versiones inmutables.
- Añadir `published_at`, `expires_at`, `deleted_at` y validación temporal en cada lectura.
- Mantener compatibilidad con pedidos/regalos actuales mediante una migración reversible.
- Agregar preview privado que nunca crea licencia activa.

## Fase 2 — Vertical de compra y licencia (P0)

**Dependencias:** Fase 1.  
**Contrato:** la cotización server-side se congela en el pedido; el webhook verificado es la única fuente de pago automático.

- Stripe Checkout o Payment Element según decisión comercial posterior.
- Webhook firmado, idempotencia, conciliación, cancelación y reembolso.
- Activación transaccional sólo después de confirmar pago.
- No aceptar precio, moneda, vigencia o estado desde el navegador.
- Mantener modo manual sólo como operación interna explícita mientras se migra.

## Fase 3 — Runtime seguro y grupo (P0)

**Dependencias:** Fases 1 y 2.

- Implementar una licencia o invitación por participante de `order_items`.
- Identificadores opacos, acceso por recurso y límites de lectura/escritura.
- Endpoint de sesión con expiración, nonce y estado mínimo.
- Endpoint `complete` que valide reglas proporcionales; no confiar en `won=true` del cliente.
- Repetición sin duplicar recompensas; idempotencia y pruebas concurrentes.
- Validar URLs externas (`https:`) y resolver el límite de payload para grupos.

## Fase 4 — Calidad de lanzamiento (P0)

- Worker local automatizado con base D1 temporal y secreto de prueba efímero.
- Unit tests para validadores, precios, estados, URLs, expiración y serialización.
- Integration tests para aislamiento entre compradores, pago duplicado, activación concurrente, revocación y expiración.
- E2E móvil/escritorio para preview, compra, activación, primer juego, retorno y acceso alternativo.
- Resolver lint compatible con TypeScript 7 o fijar una versión soportada con ADR.
- Revisar CSP, headers, CORS, logs, backups y recuperación.

## Fase 5 — Eventos y operación (P1)

- RSVP, pases QR de uso único, permisos del anfitrión y recordatorios.
- Cron para vencimientos y limpieza; cola idempotente para tareas pesadas.
- Retención, exportación y borrado con trazabilidad.
- Métricas agregadas de conversión, finalización, costo y uso; sin capturar contenido innecesario.

## Fase 6 — Temporadas y escalamiento comercial (P2)

- Collections/campaigns administrables sin deploy.
- Calendarios con timezone IANA y desbloqueos server-side.
- R2 privado para assets sólo después de consentimiento, escaneo, cuotas y URLs firmadas.
- Roles administrativos y mínimo privilegio.
- B2B/POS, cupones, multijugador y marketplace sólo con casos de uso medidos.

## Dependencias entre equipos

| Área | Responsable principal | Entregable | No puede cambiar sin acuerdo |
|---|---|---|---|
| Arquitectura/Worker/D1 | Codex | contratos, migraciones, estados, integración | schema y API públicas |
| Producto/UX/juegos | Claude | flujos, accesibilidad, runtime y contenido | estados de UI y configuración validada |
| Seguridad/pruebas/optimización | Kimi | threat model, pruebas, revisión de bundles y rendimiento | criterios de aceptación y controles |

El integrador debe revisar cada PR o conjunto de cambios, ejecutar la matriz de pruebas y actualizar `HANDOFF.md`.
