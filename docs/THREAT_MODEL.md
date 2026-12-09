# Modelo de amenazas inicial

## Activos

- Configuración privada, nombres, mensajes y datos de eventos.
- Licencias, pagos, precios, vigencias y recompensas.
- Tokens de comprador, slugs de destinatario y sesión administrativa.
- Motor, recursos, plantillas y ventaja comercial de MCXI.
- Disponibilidad y costo de D1/Workers/R2.

## Actores

1. Visitante anónimo que manipula el frontend.
2. Destinatario que comparte o pierde su enlace.
3. Comprador que intenta acceder a otro pedido.
4. Bot que enumera, reproduce o crea pedidos masivos.
5. Usuario que falsifica resultados de juego o redención.
6. Administrador comprometido o colaborador con permisos excesivos.

## Controles requeridos

| Amenaza | Control server-side | Prueba mínima |
|---|---|---|
| Precio manipulado | cotización calculada y congelada en servidor | cambiar precio en JSON no cambia pedido |
| Activación sin pago | transición condicional + webhook idempotente | redirect sin webhook no activa |
| Replay de recompensa | nonce, estado y redención atómica | dos completes producen una recompensa |
| Acceso entre compradores | autorización por recurso/token opaco | token A no devuelve datos de B |
| Enlace vencido | `expires_at` validado en cada GET | job retrasado no mantiene acceso |
| CSRF admin | Origin estricto y cookie segura | POST/PATCH sin Origin devuelve 403 |
| XSS en contenido | sanitización contextual y CSP | HTML/script no ejecuta en juego/exportación |
| Abuso de D1 | rate limit, deduplicación y métricas separadas | bot no genera escrituras ilimitadas |
| Copia del motor | control de exportación, licencia, recursos y snapshots | endpoints públicos no sirven engine pagado |
| Filtración de media | R2 privado, MIME/size/virus scan, URL firmada | asset sin token devuelve 404/403 |

## Regla de confianza

El navegador puede presentar UI, ejecutar el minijuego y guardar preferencias locales. No puede autorizar acceso, fijar precio, declarar pago, adelantar fechas ni emitir recompensas.
