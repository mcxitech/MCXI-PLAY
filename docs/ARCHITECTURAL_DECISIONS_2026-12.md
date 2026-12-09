# Decisiones arquitectónicas — diciembre de 2026

## ADR-023 — Monolito modular antes que microservicios

Mantener un Worker, D1 y frontend en el repositorio actual, separando internamente catálogo, experiencias, licencias, lifecycle, eventos, comercio y runtime mediante contratos de dominio. La escala actual no justifica complejidad distribuida.

## ADR-024 — El servidor es la frontera de confianza

El cliente nunca decide precio final, pago, vigencia, permisos, fecha de desbloqueo ni recompensa. React y Phaser presentan y ejecutan; el Worker autoriza y persiste.

## ADR-025 — Versionar experiencias publicadas

Las compras publicadas deben apuntar a snapshots inmutables de plantilla y configuración. Un cambio de catálogo afecta borradores o futuras compras, nunca experiencias ya publicadas.

## ADR-026 — Cerrar un vertical antes de expandir el catálogo

Antes de Seasons, Marketplace, álbumes o multijugador se debe cerrar un flujo verificable de preview, pedido, pago, licencia, expiración, juego, revelación y pruebas.

## ADR-027 — Media de usuario deshabilitada hasta contar con controles privados

No aceptar fotografías de personas ni música subida por usuarios en el MVP. Sólo marcas, ilustraciones propias y audio original/licenciado administrado por MCXI. R2 privado, URLs firmadas, retención, eliminación, consentimiento y licencias son requisitos previos para cambiar esta decisión.

## ADR-028 — Compatibilidad hacia atrás de enlaces

La migración a `Experience` no puede romper `public_slug`, `buyer_token` ni rutas existentes. Se agregarán tablas/columnas y adaptadores antes de retirar el modelo `gifts`; los enlaces ya entregados requieren una política explícita de vigencia.
