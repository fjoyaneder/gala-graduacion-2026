# Gala de Graduación 2026

Buscador estático para consultar asignaciones de mesa desde el teléfono. Usa HTML, CSS y JavaScript. El navegador carga las asignaciones desde `docs/data/invitados.json` y realiza la búsqueda sin distinguir tildes ni mayúsculas.

| Ruta | Contenido |
|---|---|
| `docs/index.html` | Página de inicio y formulario de búsqueda |
| `docs/css/estilos.css` | Estilos de la página |
| `docs/js/buscador.js` | Carga de los datos y búsqueda |
| `docs/data/invitados.json` | Asignaciones de mesa |
| `docs/images/` y `docs/fonts/` | Imágenes y fuentes del sitio |
| `docs/.nojekyll` | Indica a GitHub Pages que sirva los archivos estáticos directamente |

## Despliegue local

Desde la raíz del proyecto, inicia el servidor de Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abre [el buscador local](http://127.0.0.1:8000/). El servidor permite que el navegador cargue el JSON por HTTP. Durante el despliegue local se verificó que tanto la página como `/data/invitados.json` respondieran con HTTP 200.

Para probar el buscador, escribe un nombre conocido del listado y verifica su mesa. Repite la consulta con otras mayúsculas o sin tildes y prueba una cadena que no aparezca en el listado para comprobar el mensaje sin resultados. Detén el servidor con `Ctrl+C`.

## Repositorio en GitHub

El commit inicial `874fc65` («Agrega sitio de la gala de graduación 2026») figura en `origin/master`. El remoto `origin` apunta al [repositorio fjoyaneder/gala-graduacion-2026](https://github.com/fjoyaneder/gala-graduacion-2026).

La identidad de Git se configuró con alcance local para los próximos commits. Si trabajas desde otro clon, puedes configurarla en ese repositorio con tus datos.

```sh
git config --local user.name "Tu nombre"
git config --local user.email "tu-correo@ejemplo.com"
git var GIT_AUTHOR_IDENT
```

Para subir una actualización desde la rama `master`, prepara los archivos que quieras incluir con `git add`, revisa el contenido con `git diff --cached` y crea el commit. Después ejecuta:

```sh
git push origin master
```

La rama `EventFlow` contiene el módulo Digital Memories y el backend de recepción privada. Usa `git push -u origin EventFlow` para subirla a GitHub. GitHub Pages se publica desde la rama configurada para el sitio y Apps Script usa su propia implementación versionada.

## Publicación en GitHub Pages

1. Revisa los archivos que se pueden publicar antes de activar Pages. La planilla Excel original está versionada bajo `docs/data/`, que forma parte de la carpeta de publicación. Si debe mantenerse privada, retírala de esa carpeta antes de desplegar y revisa su presencia en el historial. Confirma con la organización qué nombres e imágenes pueden publicarse.
2. En **Settings → Pages → Build and deployment**, selecciona **Deploy from a branch**.
3. Selecciona la rama `master` y la carpeta `/docs`, y pulsa **Save**. Pages actualizará el sitio cuando lleguen cambios a esa rama.
4. Revisa el despliegue en **Actions**. Cuando termine, abre la dirección indicada en **Settings → Pages** y habilita **Enforce HTTPS** cuando esté disponible.

La URL esperada es [fjoyaneder.github.io/gala-graduacion-2026](https://fjoyaneder.github.io/gala-graduacion-2026/). Usa la dirección que muestre GitHub Pages para generar el QR. Antes de imprimirlo, escanéalo desde un teléfono con datos móviles y verifica que el buscador abra y muestre las mesas correctas.

Consulta la [guía de GitHub para configurar el origen de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Actualizar las mesas

1. Guarda la planilla original fuera del repositorio como archivo de trabajo.
2. Cuando la organización apruebe la publicación de los nombres, actualiza `docs/data/invitados.json` con un registro por asignación. Cada registro contiene `nombre` como texto y `mesa` como entero positivo.
3. Verifica las mesas contra el plano y revisa los duplicados. Conserva los homónimos que tengan asignaciones distintas.
4. Prueba el listado en local, sube el cambio a GitHub y comprueba el sitio una vez que termine el despliegue de Pages.

El JSON completo será público y descargable al publicar el sitio. Incluye únicamente los nombres que los invitados necesitan reconocer y sus mesas. Después del evento, retirar el archivo del sitio limita su exposición futura, aunque el historial de Git y las copias descargadas pueden conservarlo.

## EventFlow · Digital Memories

La recepción de recuerdos se configura en `docs/config/evento.json`. Con `features.memories: false`, la tarjeta se oculta. Si falta una URL válida, la tarjeta informa que la recepción está pendiente y el buscador sigue funcionando. `features.seating` y `features.gallery` quedan reservados para futuras funciones. Digital Memories no carga ni modifica el listado de invitados.

### Conectar un formulario de recepción

1. Solicita a los organizadores un enlace público de **recepción** de archivos. Verifica en una sesión sin iniciar que acepta envíos y que los invitados no pueden listar, descargar ni borrar archivos recibidos.
2. Conserva `storage.provider: "external"` y `storage.mode: "redirect"`. Configura el enlace HTTPS en `storage.uploadUrl` y agrega el origen exacto autorizado a `storage.allowedOrigins`. El origen incluye protocolo y dominio, y puerto si corresponde, sin ruta ni barra final. Usa únicamente enlaces destinados a los invitados. GitHub Pages expone todo este JSON.
3. Comprueba desde un teléfono que el servicio abre y permite enviar los formatos esperados. Las restricciones y la confirmación de esos envíos dependen del formulario. EventFlow abre el formulario en la misma pestaña.

### Probar la interfaz de carga

Inicia el servidor local descrito arriba. Abre `http://127.0.0.1:8000/?memoriesDemo=success` y agrega archivos. Usa `memoriesDemo=partial` para simular un fallo en el segundo archivo y reintentar solo ese archivo, `memoriesDemo=error` para simular un fallo persistente o `memoriesDemo=indeterminate` para probar la carga sin porcentaje. La simulación funciona únicamente con hosts de loopback y mantiene los archivos en el navegador.

Los formatos, cantidades y tamaños del flujo local se ajustan en `uploads` (1 MB = 1 000 000 bytes). HEIC y HEIF pueden seleccionarse aunque el navegador no pueda generar su miniatura. El selector principal permite elegir varios archivos, y el control de cámara solicita captura cuando el dispositivo la admite.

### Preparar una integración nativa

Para habilitarla se requiere configurar `storage.mode: "native"` y proporcionar un adaptador a `startMemories({ nativeProvider })` en el punto de inicialización. El adaptador necesita un `id` que coincida con `storage.provider` y un método `upload(file, { onProgress })`. Puede informar un porcentaje real o dejar el progreso indeterminado. Solo debe devolver `{ confirmed: true }` tras verificar la recepción del archivo. La selección y las confirmaciones se conservan mientras la página siga abierta. El backend debe validar formatos y límites, proteger el acceso a los archivos y diseñar las operaciones de carga para que repetir un envío cuya respuesta se perdió no cree duplicados.

### Archivos de la implementación

| Ruta | Cambios |
|---|---|
| `docs/index.html` | Tarjeta y diálogo entre el buscador y la foto del curso |
| `docs/css/recuerdos.css` | Estilos del módulo, reutilizando la paleta y las fuentes existentes |
| `docs/js/recuerdos.js` | Selección, validaciones, previsualizaciones, progreso y recuperación de errores |
| `docs/js/storage/storage-provider.js` | Selección del adaptador, simulación local y contrato de carga nativa |
| `docs/js/storage/external-provider.js` | Validación HTTPS y del origen autorizado |
| `docs/config/evento.json` | Configuración pública del evento y límites multimedia |

Antes de publicar esta rama, guarda una copia privada de `docs/data/LISTA DE PERSONAS POR MESA-GALA DENHAM SCHOOL..xlsx` fuera del repositorio y retira el archivo versionado de la carpeta de publicación. Si ya estuvo accesible, revisa con los responsables la exposición en el historial y en despliegues anteriores. Confirma también que la organización autoriza publicar el JSON de asignaciones y la foto del curso. Conserva la URL de Pages vinculada al QR existente al cambiar la rama de publicación.

## Recepción privada en Google Drive · EventFlow V2.1

GitHub Pages sigue sirviendo el buscador y el QR existente. La tarjeta abre una aplicación web de Google Apps Script en la misma pestaña. La pantalla de carga usa `google.script.run` para enviar un formulario con un archivo por llamada. HTML Service convierte el campo de archivo en un Blob. El navegador muestra cuántos archivos confirmó el servidor después de verificar cada archivo en Drive. [Formularios en HTML Service](https://developers.google.com/apps-script/guides/html/communication#forms)

### Preparar Drive y Apps Script

1. En **Mi unidad** de la cuenta organizadora, crea `EventFlow/Denham-Gala-2026/Fotografias` y `EventFlow/Denham-Gala-2026/Videos`. Usa carpetas nuevas, sin archivos previos, y deja el acceso restringido al propietario, incluidos los permisos heredados. Copia el ID de la carpeta padre `Denham-Gala-2026` desde su URL. El backend comprueba que la carpeta del evento y la carpeta de destino pertenezcan a la cuenta que ejecuta la app y que tengan únicamente permiso de propietario.
2. Crea un proyecto independiente de Apps Script con la cuenta organizadora. Copia los archivos de `backend/google-apps-script/` al editor con sus nombres y tipos correspondientes. En **Configuración del proyecto**, habilita la visualización del manifiesto y copia `appsscript.json`. Comprueba que figure el servicio avanzado **Drive API v3**. Si el proyecto usa un proyecto estándar de Google Cloud, habilita además Drive API en dicho proyecto. [Servicio avanzado de Drive](https://developers.google.com/apps-script/advanced/drive)
3. En **Configuración del proyecto → Propiedades del script**, agrega las siguientes propiedades. Usa un proyecto y carpeta dedicados a este evento. El backend crea `MEMORIES_STATE` al guardar la primera reserva. Esa propiedad contiene el contador, las reservas y una clave interna. Consérvala en Apps Script.

| Propiedad | Valor |
|---|---|
| `EVENT_ID` | `denham-gala-2026` |
| `DRIVE_FOLDER_ID` | ID de `Denham-Gala-2026` |
| `EVENT_ENABLED` | `false` durante la preparación, `true` al abrir la recepción |
| `EVENT_START_DATE`, `EVENT_END_DATE` | Fechas reales con hora y zona, por ejemplo `2026-12-15T18:00:00-03:00`. El inicio es inclusivo y el fin exclusivo. |
| `EVENT_ACCESS_CODE` | Código aleatorio de 12 a 128 caracteres ASCII sin espacios. Entrégalo por un canal privado. |
| `RETURN_URL` | `https://fjoyaneder.github.io/gala-graduacion-2026/`, o la URL HTTPS que ya utiliza el QR |
| `MAX_PHOTOS`, `MAX_VIDEOS` | `10` y `2` por selección en la interfaz |
| `MAX_PHOTO_SIZE_MB`, `MAX_VIDEO_SIZE_MB` | `15` y `25` por archivo, verificados en servidor |
| `MAX_EVENT_STORAGE_GB` | `30`, verificado en servidor. El backend comprueba además la cuota disponible de la cuenta cuando Drive informa un límite. |

4. En **Implementar → Nueva implementación → Aplicación web**, selecciona **Ejecutar como yo** y **Cualquier persona**, si la cuenta y su administrador ofrecen acceso anónimo. Autoriza Drive como propietario. El ámbito de Drive permite acceder a la carpeta preexistente y consultar la cuota de la cuenta. Si solo aparece acceso para usuarios autenticados, la configuración de esa cuenta no permite el flujo anónimo propuesto. [Aplicaciones web de Apps Script](https://developers.google.com/apps-script/guides/web)
5. Copia la URL productiva que termina en `/exec`. Abre esa URL en una ventana privada sin sesión Google, habilita temporalmente el evento dentro de su intervalo y completa las pruebas de aceptación de abajo. Prueba con una carpeta y proyecto independientes si vas a hacer pruebas de saturación.
6. En `docs/config/evento.json`, conserva `storage.provider: "google-apps-script"`, `storage.mode: "redirect"` y `storage.allowedOrigins: ["https://script.google.com"]`. Pega la URL `/exec` en `storage.uploadUrl`. El frontend acepta URLs HTTPS de implementación de Apps Script, incluidas las variantes de Workspace admitidas, y deja disponible el buscador cuando falta la URL. La opción histórica `external` sigue disponible para otros formularios. Las instrucciones de “Conectar un formulario de recepción” describen esa opción.
7. Publica la versión revisada de `docs/` mediante el origen de publicación de Pages del repositorio existente y verifica el QR ya impreso. Para actualizaciones en Apps Script, edita la implementación existente y selecciona una versión nueva para conservar la URL `/exec`.

Para mantener el backend desde VS Code se puede usar `clasp` como alternativa al editor web. Configura `rootDir` en `backend/google-apps-script` y vincula el proyecto en una configuración local. Habilita Apps Script API si la cuenta lo permite. Revisa los cambios antes de `clasp push`, y actualiza la implementación existente cuando hayas verificado una versión. Mantén `.clasprc.json`, tokens y códigos fuera de Git. [Guía de clasp](https://developers.google.com/apps-script/guides/clasp)

### Operación y pruebas de aceptación

- Prueba en Safari iOS y Chrome Android sin sesión Google. Usa JPEG, HEIC/HEIF, MP4 y MOV reales, incluye una captura desde cámara y ensaya archivos cercanos a 15 y 25 MB. La comprobación de firma identifica el contenedor, pero no sustituye un decodificador o un análisis antivirus. Algunos formatos pueden carecer de miniatura según el navegador.
- Prueba que los archivos solo aparezcan en las carpetas privadas, con nombres únicos. El RPC devuelve confirmación al finalizar, sin enlaces Drive ni acceso a los archivos. Usa el código incorrecto, prueba sin consentimiento y cierra el evento mientras queda una cola abierta. Cambiar `EVENT_ENABLED` a `false` bloquea nuevas escrituras en la siguiente verificación. Una operación de escritura que Drive ya está ejecutando puede finalizar.
- Prueba desde dos dispositivos, corta la conexión durante un envío, restáurala y reintenta en la misma pestaña. La reserva contiene un ID de Drive pregenerado que se reutiliza aunque se pierda la respuesta. La sesión mantiene en memoria la selección y los archivos confirmados. Tras recargar la página se inicia una selección distinta. [Subidas e IDs pregenerados en Drive](https://developers.google.com/workspace/drive/api/guides/manage-uploads)
- El servidor serializa las escrituras con un bloqueo de script y contabiliza el espacio reservado y confirmado bajo ese bloqueo. Las reservas sin inicio caducan a los 30 minutos. Si una escritura comenzó y su estado quedó incierto, conserva la reserva hasta un reintento o hasta ejecutar `reconcileClosedEvent_` desde el editor, con el evento deshabilitado y pasados al menos 30 minutos. El contador mide las recepciones de ese evento, incluso si luego se borran archivos manualmente. No borres `MEMORIES_STATE` para recuperar espacio.
- Cada cola envía un archivo a la vez. Cuando Web Locks está disponible en el contexto de Apps Script, también se evita iniciar una segunda cola desde otra pestaña del mismo navegador. El backend limita las reservas pendientes y las admisiones y los intentos incorrectos mediante un límite global de mejor esfuerzo. Concurrencia alta o intentos repetidos pueden demorar temporalmente a invitados legítimos. El código compartido controla el acceso a la recepción, pero no identifica individualmente a cada invitado.
- Los tamaños de 15 y 25 MB son objetivos de configuración. La transferencia de Blob, sus límites efectivos, el manejo de memoria, el rendimiento simultáneo y el acceso anónimo deben validarse en la implementación real. Si los archivos cercanos al límite fallan, reduce los tamaños y repite la prueba en ambos navegadores. La interfaz muestra el progreso por archivo confirmado, sin porcentajes de bytes ni carga reanudable. [Cuotas de Apps Script](https://developers.google.com/apps-script/guides/services/quotas)

### Corrección de carga y diagnóstico

- El navegador comprueba que el formulario contiene el archivo seleccionado antes de pedir una reserva. Si la preparación falla, la cola permite reintentar sin consumir una reserva.
- El cliente comprueba los contratos RPC y marca cada archivo como almacenado tras recibir `ok: true` y `stored: true`. El mismo ticket permite recuperar la confirmación si se pierde una respuesta.
- Ante un fallo, busca `UPLOAD_STARTED` en la consola del iframe y usa su `correlationId` para localizar `reserveUpload` y `uploadMemory` en **Ejecuciones**. `BACKEND_RESPONSE_CREATED` indica el código y la última etapa alcanzada. Si falla la configuración de Drive, ejecuta `diagnosticarRecepcion_` desde el editor con la cuenta organizadora para verificar propiedades y carpetas.
- Las pruebas locales con servicios simulados cubrieron fotos, video, carga múltiple, errores RPC, reintentos sin duplicados y el buscador. El operador confirmó que el incidente de carga se resolvió tras la actualización.

Consulta el [informe de diagnóstico](BUGFIX_REPORT.md) y la [guía de actualización manual de Apps Script](APPS_SCRIPT_UPDATE_GUIDE.md). Para aplicar este fix se reemplazan cinco archivos en el editor y se crea una nueva versión de la implementación existente, conservando la URL `/exec`. El manifiesto local sigue siendo el mismo.
