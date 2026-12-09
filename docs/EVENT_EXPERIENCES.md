# Experiencias para eventos

MCXI Play evoluciona de un producto de regalos individuales a una plataforma de invitaciones jugables para ocasiones y grupos.

## Entregado

- Posicionamiento de portada orientado a eventos.
- Filtros por ocasión: baby shower, cumpleaños, boda, salida, equipo, amor y amistad.
- Constructor `/crear-evento` para crear un mismo momento para varias personas.
- Selección de duración: Flash, Momento y Experiencia.
- Mensaje compartido con nombres, minijuego e icono por invitado.
- Selección de minijuegos iguales o diferentes.
- Descuento por volumen para 5, 10 y 25 invitados.
- Migración `0008_event_experiences.sql` y endpoint `POST /api/event-orders`.

## Pendiente antes de producción

1. Activar varios regalos desde un pedido de evento después de confirmar el pago.
2. Añadir vista administrativa de `order_items` y enlaces por invitado.
3. Guardar imágenes reales en R2 o un servicio de almacenamiento; actualmente el constructor registra el nombre del archivo como placeholder.
4. Sustituir transferencia manual por Stripe Checkout y webhook firmado.
5. Probar límites de precio, reintentos, reembolsos y pedidos de 100 invitados.

## Decisión comercial provisional

El precio base se calcula por la suma de los minijuegos elegidos, multiplicada por la duración y reducida por volumen. Los precios finales y extras visuales deben confirmarse antes de publicar Stripe.
