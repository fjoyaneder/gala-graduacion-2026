# Smart Gallery · Arquitectura V2.2

## Estado actual y decisión

GitHub Pages sirve `docs/`, el buscador y el acceso a Memories. Apps Script HTML Service recibe un archivo por formulario mediante `google.script.run`, valida el evento, el consentimiento y el archivo, y escribe en Drive privado con un ID reservado. El backend usa metadatos de Drive para verificar recepción. La aprobación para exhibir imágenes requiere un consentimiento separado. Los originales existentes y los mecanismos de carga quedan bajo el flujo actual.

| Alternativa | Privacidad y autenticación | Entrega y compatibilidad | Cuota, costos y complejidad |
|---|---|---|---|
| A. Galería dentro de Apps Script | El servidor podría verificar sesión y aprobación antes de leer Drive. HTML Service evita CORS para RPC al ejecutarse en su propia página | Útil para metadatos y pruebas de vistas individuales. Content Service expone texto y redirige sus respuestas. Enviar blobs por Base64 aumenta memoria y tráfico. Falta un canal acreditado de video con rangos y caché | Compite por ejecución, concurrencia y URL Fetch con servicios de Apps Script. No se justifica en un evento con audiencia variable |
| B. GitHub Pages con acceso controlado | Requiere API autenticada y de alcance por evento. CORS explícito para la procedencia autorizada y validación de sesión y aprobación en cada acceso | Un proxy especializado puede entregar binarios, rangos y MIME correctos. Si lee Drive por cada solicitud, agrega latencia y presión de cuota | Requiere operación, observabilidad y prueba de carga. Costos dependen del proveedor, procesamiento y tráfico |
| C. GitHub Pages con catálogo desacoplado y derivados privados | El servicio autoriza solo activos aprobados y emite acceso breve o sesiones restringidas. Originales permanecen en Drive | Derivados adecuados para miniaturas, previews y video web. Con CDN privada se puede controlar caché y concurrencia | Requiere procesamiento, almacenamiento y distribución adicionales. Costos de egreso, almacenamiento y cómputo por cotizar según volumen, duración y concurrencia |

Google documenta que el enlace de miniatura de Drive es temporal, requiere autenticación para archivos privados y no está pensado para consumo directo desde una app web. Drive API admite rangos para blobs mediante solicitudes autorizadas, lo que no convierte ese endpoint en un servicio de distribución para invitados. [Drive Files v3](https://developers.google.com/workspace/drive/api/reference/rest/v3/files) · [Descargas y rangos](https://developers.google.com/workspace/drive/api/guides/manage-downloads) · [Content Service](https://developers.google.com/apps-script/guides/content) · [Cuotas de Apps Script](https://developers.google.com/apps-script/guides/services/quotas)

**Decisión implementada.** GitHub Pages aloja la interfaz y un proveedor demo de catálogo local. No hay tráfico para catalogar o servir recuerdos desde Drive. La alternativa C es candidata a un piloto técnico previa autorización y estimación de costos. El costo incremental de esta demo es cero. La distribución real queda deshabilitada.

## Contrato y paginación

El adaptador `list({ before, after, limit })` devuelve `{ items, total, next }`. `before` pagina hacia registros más antiguos y `after` consulta altas posteriores al marcador conocido. `next` es un cursor opaco o `null`. La demo usa identificadores sintéticos del tipo `demo-40` como cursores y orden temporal estable. Un servicio real debe usar una posición compuesta por fecha de recepción e identificador opaco y limitar tamaño y alcance al evento autorizado. Las altas deben poder recorrerse hasta agotar el cursor si superan una página.

Cada tarjeta usa `mediaId`, `eventId`, `mediaType` (`photo` o `video`), `mimeType`, `width`, `height`, `duration` en segundos o `null`, `description`, `createdAt`, `status`, `thumbnail` y `preview`. La demo sirve archivos independientes para miniatura y visor. El original queda fuera del contrato público. El acceso de descarga, si se autoriza, será un permiso separado verificado en servidor. Quitar el botón de descarga no impide copiar un recurso ya entregado.

## Moderación y archivos existentes

- Estados privados del catálogo: `pending`, `approved`, `rejected` y `hidden`. La demo filtra antes de devolver datos y solo expone muestras aprobadas al controlador de la galería. Todos los archivos estáticos de ejemplo son sintéticos y carecen de datos privados.
- El servicio futuro debe registrar nuevas recepciones como `pending`, asociar evidencia de autorización de exhibición y exigir autenticación administrativa para aprobar, rechazar u ocultar. Debe validar el acceso por evento, registrar cambios de estado, invalidar derivados compartidos y aplicar la retención. El QR enlaza al evento y no sustituye autenticación.
- Un catálogo privado pequeño puede usar una hoja administrada con filas indexadas por evento, estado y cursor, o un almacenamiento indexado si el volumen o la concurrencia lo exige. Evitar una entrada creciente en Script Properties o enumerar Drive en cada visita. Para históricos, ejecutar un inventario autenticado e idempotente por lotes con identificadores privados e iniciar en `pending`. La indexación y el procesamiento de históricos están pendientes. No se cambió el consentimiento ni se añadieron RPC de administración.

## Rendimiento y control operativo

La demo muestra hasta 24 fichas al abrir, solicita miniaturas JPEG perezosas y usa decodificación asíncrona. Las previsualizaciones y el video se abren bajo demanda. El sondeo evita solapamientos, se pausa con la pestaña oculta y usa espera creciente ante fallos. Para demostrar una novedad, el modo `live` adelanta el primer sondeo a cuatro segundos y luego usa el intervalo configurado de 30 a 60 segundos. El catálogo sintético y los derivados pesan aproximadamente 376 KiB en disco. Antes de producción hay que medir LCP, CLS, INP y capacidad con red y dispositivos representativos.

La separación del proveedor, el controlador, las fichas y el visor permite reutilizar el catálogo en una futura línea de tiempo o pantalla de evento. Esta versión no incorpora esas experiencias.

## Configuración, despliegue y rollback

1. Desde la raíz usa `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`. Abre `http://127.0.0.1:8000/?galleryDemo=live`. Para acceder al flujo de carga sin salir del entorno local, añade `&memoriesDemo=success`.
2. Escenarios de galería: `live`, `loading`, `empty`, `error`, `offline`, `video-error` y `disabled`. El parámetro solo se acepta sobre loopback. `experience.smartGallery.refreshIntervalSeconds` y `pageSize` ajustan la demo. `enabled: false` documenta el estado de publicación real. Activarlo por sí solo no habilita un servicio de catálogo real.
3. Si se autoriza publicar esta versión, subir los cambios a la rama que sirve `docs/` en GitHub Pages. Verificar que la portada publicada conserva Seating y Memories, oculta Smart Gallery incluso con el parámetro demo y mantiene la misma URL del QR. El backend de Apps Script no requiere actualización.
4. Para revertir después de publicar, revertir el commit de Smart Gallery en la rama que sirve Pages y esperar el redespliegue. Para evitar revertir también la optimización de Memories, aislar ambos cambios en commits al publicarlos.
