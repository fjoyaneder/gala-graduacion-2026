# EventFlow Memories V2.1 · Diagnóstico de carga

**Estado al 3 de diciembre de 2026.** Corrección local implementada y probada con servicios simulados. Causa del fallo en producción pendiente de confirmar. **NO-GO para dar por validada la recepción** hasta completar la prueba real y anónima descrita en la guía.

## Incidente y evidencia

Al enviar una foto, la interfaz muestra «0 de 1 archivos almacenados. No pudimos confirmar el envío. Puedes reintentar con la misma selección». El operador confirmó que un RPC simple y otro con Base64 de 23 bytes funcionaron, y que el editor pudo escribir un archivo de 28 bytes en Drive. Son pruebas de caminos distintos a la transferencia de un formulario multimedia y la escritura mediante el servicio avanzado desde la implementación anónima.

## Flujo revisado

1. GitHub Pages abre la URL HTTPS `/exec` configurada mediante el proveedor externo. La búsqueda de mesas carga su JSON por separado.
2. `doGet` renderiza `Index.html` y aplica la ventana del evento. El navegador valida la selección, conserva cada `File` y genera un UUID por elemento.
3. `transfer` prepara el campo de archivo con `DataTransfer`. `reserveUpload` recibe metadatos, código y consentimiento, comprueba límites y reserva un ID de Drive con un ticket firmado.
4. `uploadMemory` recibe el formulario como argumento único. HTML Service entrega `media` como Blob y los demás campos como texto. El navegador usa una URL de objeto para la vista previa. Los bytes se leen en Apps Script mediante `getBytes()`. [Comunicación de HTML Service](https://developers.google.com/apps-script/guides/html/communication#forms)
5. El servidor comprueba el evento, el ticket, el tamaño exacto y la firma binaria. Comprueba la carpeta del evento y la subcarpeta privada `Fotografias` o `Videos`, y escribe con el ID reservado. Verifica metadatos y contabiliza la confirmación bajo el bloqueo. Un reintento con el mismo ticket comprueba primero si Drive ya guardó el archivo. [IDs pregenerados de Drive](https://developers.google.com/workspace/drive/api/guides/create-file#generate_ids_to_use_with_your_files)
6. El cliente marca «Almacenado» cuando recibe `ok: true` y `stored: true`. No se detectaron variantes `withFailHandler` ni `testPayLoad` en el código local. Las llamadas RPC apuntan a las dos funciones globales y sus auxiliares privados terminan en guion bajo.

## Origen exacto del mensaje

| Texto | Ubicación actual | Condición |
|---|---|---|
| «No pudimos confirmar el envío» y «Puedes reintentar con la misma selección» | `Scripts.html:28`, diccionario `messages.RETRY`, usado por `send` | Fallo reintentable del backend, del RPC, de la preparación o de la cola, o respuesta inesperada |
| «La recepción no está disponible en este momento» | `Scripts.html:27`, `messages.CONFIG`, usado por `send` | El backend devuelve `CONFIG`, por ejemplo al fallar una comprobación de configuración, privacidad o integridad |
| «archivos almacenados» | `Scripts.html:268`, `send` | Resumen de una cola incompleta con el conteo confirmado y el mensaje aplicable |

## Defectos y correcciones

- **Defecto verificado.** El manejador de fallo RPC descartaba el error y el `catch` de la cola ocultaba excepciones de preparación. Un fallo síncrono podía dejar el archivo marcado «Enviando». El cliente ahora distingue preparación, llamada, callback y contrato, valida la respuesta y actualiza el elemento al fallar.
- **Defecto verificado.** La reserva se hacía antes de comprobar si el formulario podía transportar el archivo, lo que podía ocupar un cupo hasta su vencimiento. Ahora se verifica el campo de archivo antes de reservar. Una preparación fallida se maneja como reintentable dentro de la cola.
- **Defecto verificado.** Las excepciones inesperadas de Apps Script podían terminar como `RETRY` sin registro. Las trazas ahora indican la última etapa y clasifican la excepción sin copiar el mensaje del proveedor. El UUID de la selección vincula consola y ejecución. Las trazas incluyen duración, tamaño y MIME en las etapas donde están disponibles. Se omiten identificadores de Drive, nombres de archivos, código, ticket y contenido.
- **Causa raíz en producción pendiente.** El mensaje observado por sí solo no permite elegir entre rechazo del formulario o del RPC, una diferencia con la versión desplegada, una excepción al reservar o un fallo de lectura, validación o escritura. No hay evidencia para migrar a Base64. No se conoce el límite real de transferencia del despliegue en cada navegador.
- **Configuración revisada.** Los nombres de las Script Properties coinciden con el README. El indicador de apertura requiere `true` exacto y las fechas requieren zona explícita, con inicio inclusivo y cierre exclusivo. El manifiesto usa V8, Drive avanzado v3 y scope de Drive. No se inspeccionaron propiedades, versión remota, permisos ni cuenta de ejecución en producción.

Archivos de Apps Script modificados: `Index.html`, `Scripts.html`, `Code.gs`, `Storage.gs` y `Validation.gs`. Se agregaron este informe y `APPS_SCRIPT_UPDATE_GUIDE.md`.

## Pruebas y aceptación

Se ejecutó un banco local temporal con GJS, DOM y Google simulados. Las muestras sintéticas prueban tamaños y firmas, no decodificación visual. Se comprobó el contrato de formulario como argumento único, Blob simulado, autorización, firma inválida, excepción síncrona, callback fallido, respuesta malformada, preparación fallida sin reserva, cola múltiple y registros sin datos sensibles. Se simuló una escritura con respuesta perdida y se comprobó que el reintento se confirma con una sola creación. El buscador cargó el JSON local y respondió a mayúsculas sin tildes y a una consulta sin coincidencias. También pasaron el análisis del manifiesto JSON y `git diff --check`.

| QA | Escenario | Resultado |
|---|---|---|
| 01 | Comunicación con `google.script.run` | RPC simulado pasó. El operador ya probó un RPC simple real |
| 02 | Lectura de JPG pequeño | Pasó con Blob simulado. JPG real pendiente |
| 03–06 | Codificación, payload, decodificación y Blob | Validación de formulario y Blob simulado pasó. Base64 no forma parte de este flujo |
| 07–09 | Escritura en Drive, confirmación y fallo | Pasaron con Drive y RPC simulados. Drive real vía `/exec` pendiente |
| 10–13 | JPG menor a 100 KB, de 1 MB, de 5 MB y video corto | Pasaron muestras sintéticas de esos tamaños y un MP4 sintético. Archivos reales pendientes |
| 14–15 | Carga múltiple y reintento sin duplicación | Pasaron en simulación. Repetir con archivos reales |
| 16 | Acceso sin sesión Google | Pendiente en la URL productiva |
| 17 | Buscador de mesas | Pasó con DOM simulado y el JSON local. Comprobar también desde el QR |

Para pasar a **GO**, actualizar la implementación existente y confirmar la carga, apertura en Drive, privacidad, reintento sin duplicación, acceso anónimo y regresión del buscador. Comprobar Firefox y Chrome de escritorio, Safari iOS y Chrome Android con archivos reales. No se realizó despliegue ni prueba productiva.
