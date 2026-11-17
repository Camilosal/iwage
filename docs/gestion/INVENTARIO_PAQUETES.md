# Inventario y revisión de paquetes de Alojamientos

Fecha de revisión: 17 de noviembre de 2026.

## Regla para publicar

Un paquete solo puede mostrarse o sincronizarse a Reservas si está activo, aprobado en revisión, tiene precio confirmado mayor que cero y todos sus componentes están confirmados. Los paquetes heredados dentro de la ficha de una experiencia pasan por la misma condición. Los precios provisionales y las fichas aún no reconciliadas permanecen ocultos.

## Estado observado

- La colección normalizada `paquetes` de producción no tenía registros en la consulta de inventario.
- Se encontraron tres paquetes comerciales embebidos en la configuración JSON de experiencias: **Fin de Semana en la Niebla** (COP 420.000), **Ruta del Café Completa** (COP 680.000) y **Día de Bienestar Completo** (COP 280.000). La estructura no permite confirmar que cada precio y cada componente sigan acordados con sus prestadores.
- La colección de Reservas tenía **Paquete Ecoturismo Completo** por COP 450.000 publicado, sin slug de origen ni metadatos que permitan reconciliarlo con una composición canónica.
- Las experiencias asociadas observadas incluyen **Amanecer en el Bosque de Niebla** (COP 185.000/persona) y **Jardín Medicinal y Saberes de Montaña** (COP 145.000/persona). Se conservan como precios existentes, no como confirmación de que integren hoy un paquete.
- El inventario de complementos incluía 10 registros en producción y 8 en staging. Entre ellos se observaron **Cabalgata al río** (COP 70.000/persona) y **Mercado de artesanías** con precio COP 0/grupo, además de tarifas entre COP 25.000 y COP 120.000. La diferencia de cantidades requiere reconciliación editorial antes de venderlos en conjunto.
- Se detectaron pares de alojamientos con nombres y tarifas que podrían ser duplicados: **Casa Bioclimática el Ensueño** / **Casa Bioclimática en Guamo** (COP 450.000/noche) y **Glamping EcoRetiro Ambalá** / **EcoRetiro Ambalá — Glamping & Experiencias** (COP 380.000/noche). No se fusionaron porque no hay evidencia suficiente para afirmar que sean la misma ficha.
- También aparecen tarifas por mes para **Finca El Carmen** (COP 2.800.000) y **Villa Serena** (COP 1.800.000); no se reinterpretaron como tarifa por noche ni se ajustaron.
- La colección de paquetes en el CMS de staging estaba vacía. Aún no existen en staging ofertas de prueba con componentes y precios aprobados.

## Decisiones aplicadas

No se modificaron precios, alojamientos, experiencias ni paquetes de producción. No se creó una tarifa sintética para completar la prueba comercial. El código oculta las ofertas sin aprobación completa y deja que el CMS sea la fuente de publicación cuando estén reconciliadas.

La revisión de precios no cambia el precio de un alojamiento en una modalidad distinta. Un paquete debe indicar explícitamente alojamiento, experiencia, adicionales, cantidad o unidad, vigencia, inclusiones, exclusiones, condiciones de cancelación y prestador responsable antes de confirmarse.

## Pendientes para habilitar ventas

1. Confirmar con cada establecimiento qué alojamientos y experiencias son vigentes y aclarar los pares que podrían ser duplicados.
2. Relacionar cada complemento con su prestador, unidad de cobro, disponibilidad y precio vigente; retirar o corregir precios cero cuando no representen un servicio gratuito confirmado.
3. Definir para cada paquete sus componentes, cantidades, reglas, fechas y responsable, y obtener aprobación expresa del prestador.
4. Confirmar el precio final con el aliado y, cuando aplique, incluir el costo de seguro únicamente después de definir cobertura, vigencia de actividad, emisión, exclusiones y mecanismo de bolsa.
5. Completar en Strapi los campos de revisión y precio; publicar solo después de revisar su reflejo en Alojamientos y Reservas.

## Límite de la verificación

Este inventario registra lo que se encontró en la consulta disponible. No acredita que esos importes estén vigentes ni reemplaza la confirmación de los aliados. El despliegue de los nuevos controles requiere reconstruir los servicios correspondientes de staging; producción no fue modificada.
