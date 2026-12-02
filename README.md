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
