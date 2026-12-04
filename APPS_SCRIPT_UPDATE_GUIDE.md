# Actualizar EventFlow Memories en Google Apps Script

Usa el proyecto que sirve la URL `/exec` enlazada desde EventFlow. La actualización es manual y debe hacerse sobre la implementación existente para conservar la URL.

| Archivo local | Archivo en Apps Script | Tipo | Acción | Motivo | Nueva versión |
|---|---|---|---|---|---|
| `backend/google-apps-script/Index.html` | `Index.html` | HTML | Reemplazar contenido completo | Campo de correlación del formulario | Sí |
| `backend/google-apps-script/Scripts.html` | `Scripts.html` | HTML | Reemplazar contenido completo | Preparación, trazas y validación de respuestas RPC | Sí |
| `backend/google-apps-script/Code.gs` | `Code.gs` o `Código.gs`, según el nombre del editor | Script | Reemplazar contenido completo del archivo que contiene `doGet` | Trazas y clasificación de excepciones | Sí |
| `backend/google-apps-script/Storage.gs` | `Storage.gs` | Script | Reemplazar contenido completo | Etapas de reserva y escritura | Sí |
| `backend/google-apps-script/Validation.gs` | `Validation.gs` | Script | Reemplazar contenido completo | Etapas de lectura del Blob | Sí |
| `backend/google-apps-script/Config.gs` | `Config.gs` | Script | Mantener | Configuración del evento revisada | No |
| `backend/google-apps-script/Styles.html` | `Styles.html` | HTML | Mantener | Estilos del formulario | No |
| `backend/google-apps-script/appsscript.json` | `appsscript.json` | Manifiesto | Mantener | V8, Drive API v3 y permisos existentes | No |

1. Abre el proyecto en el editor con la cuenta que administra la implementación actual. En **Implementar → Administrar implementaciones**, verifica que su URL corresponda al enlace de EventFlow.
2. Antes de pegar, compara los archivos remotos con los locales. Si encuentras ajustes productivos adicionales, conserva una copia privada y revísalos antes de sustituirlos. Copia el contenido de los cinco archivos indicados. La corrección no requiere crear archivos ni cambiar el manifiesto. Si falta un archivo de la tabla, verifica primero el nombre y el proyecto. Evita duplicar funciones globales.
3. Guarda todos los archivos. Si las funciones manuales de diagnóstico están en uno de los archivos reemplazados, conserva una copia privada si aún las necesitas. Revisa también si existen en archivos separados.
4. Selecciona **Implementar → Administrar implementaciones**. Elige la implementación de la app web, pulsa **Editar**, selecciona **Nueva versión** y pulsa **Implementar**. Conserva la URL `/exec` y verifica que el contexto de ejecución sea la cuenta propietaria y que el acceso permita la prueba anónima prevista. Guardar el código por sí solo no actualiza la versión servida. [Implementaciones de Apps Script](https://developers.google.com/apps-script/concepts/deployments)
5. Abre el QR o la página de EventFlow en ventana privada sin sesión de Google. Recarga el formulario. Con el evento abierto, selecciona un JPG real menor a 100 KB, marca el consentimiento y envía con el código autorizado.
6. Confirma que la interfaz muestra «Almacenado». Desde la cuenta organizadora, abre la fotografía en la carpeta privada `Fotografias` y verifica que se ve correctamente. Repite con JPG de 1 MB y 5 MB, y un video corto en `Videos`. Luego envía una selección pequeña de varios archivos. Prueba código incorrecto, ausencia de consentimiento y un reintento con la misma selección manteniendo la pestaña abierta. Corrobora que se guarda una sola copia por archivo. Valida el buscador desde el QR y repite la carga en Firefox, Chrome, Safari iOS y Chrome Android.
7. Si falla, habilita el nivel de depuración en la consola del navegador y enfócala en el iframe de Apps Script. Busca el `correlationId` de `UPLOAD_STARTED` y compáralo con los registros de **Ejecuciones** de `reserveUpload` y `uploadMemory`. Comparte la etapa y el código, sin copiar datos del formulario.

| Última evidencia | Qué revisar |
|---|---|
| `PAYLOAD_FAILED` | La preparación del campo de archivo se interrumpió antes de enviar el formulario |
| `RPC_FAILED` con `INVOCATION_EXCEPTION` | Revisar disponibilidad de los métodos en la versión servida |
| `RPC_FAILED` con `FAILURE_CALLBACK`, sin ejecución correlacionada | Revisar el transporte HTML Service, el navegador y la versión servida. Comparar con un JPG pequeño |
| `BACKEND_RESPONSE_CREATED` con error | Consultar `method`, `failedAfter`, `code` y `reason`. Si falla el destino, ejecutar `diagnosticarRecepcion_` desde el editor y revisar los registros |
| `DRIVE_WRITE_COMPLETED` sin confirmación en la interfaz | Mantener la selección y reintentar. El ticket permite recuperar la confirmación del mismo archivo |
| `UPLOAD_CONFIRMED` | Verificar que el archivo abre en la carpeta privada esperada |

Después de confirmar la corrección, elimina del proyecto remoto las funciones de prueba públicas que estén presentes, como `healthCheck`, `testPayload` y `testDriveWrite`, y la variante privada `testDriveWrite_` si se creó para este incidente. Conserva `diagnosticarRecepcion_` para diagnóstico desde el editor. Si hiciste esta limpieza después de publicar, genera otra versión en la misma implementación. La cuenta organizadora puede identificar y retirar manualmente solo los archivos de prueba creados por el diagnóstico. No se introdujo `DEBUG_MODE`.
