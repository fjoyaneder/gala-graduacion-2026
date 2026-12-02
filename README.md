# Gala de Graduación Senior Class - Denham School

Buscador estático para consultar la mesa asignada desde el teléfono, sin iniciar sesión. Usa HTML, CSS, JavaScript y un archivo JSON. La página muestra el logo del colegio junto al título y la foto del curso debajo del buscador.

## Estructura

| Archivo | Contenido |
|---|---|
| `docs/index.html` | Página de inicio y formulario de búsqueda |
| `docs/css/estilos.css` | Diseño adaptable en negro y dorado |
| `docs/js/buscador.js` | Búsqueda instantánea por nombre o apellido, sin distinguir tildes ni mayúsculas |
| `docs/data/invitados.json` | Distribución final de 122 asignaciones en 9 mesas |
| `docs/images/denhamschool.png` | Logo del colegio |
| `docs/images/FOTO_CURSO.webp` | Foto optimizada para la página |
| `docs/images/FOTO_CURSO.JPG` | Foto original y alternativa para navegadores sin WebP |
| `docs/fonts/` | Cormorant Garamond e Inter con sus licencias |

## Probar en local

Inicia el servidor desde la raíz del proyecto.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abre http://127.0.0.1:8000/. El navegador carga el JSON por HTTP.

El buscador actualiza los resultados automáticamente desde dos caracteres. Enter ejecuta la consulta de inmediato. Con una coincidencia se destaca la mesa asignada. Si hay más de seis, se muestran las primeras seis y se indica el total para que el invitado pueda precisar su búsqueda.

## Actualizar las mesas

La distribución actual proviene de la hoja **Final** de `LISTA DE PERSONAS POR MESA-GALA DENHAM SCHOOL..xlsx`.

1. Si cambia la distribución, actualiza `docs/data/invitados.json` a partir de esa hoja.
2. Usa un registro por asignación. Combina nombre y apellido en `nombre` y guarda `mesa` como entero positivo. Deja las notas internas en la planilla.
3. Verifica las mesas contra la planilla y revisa los duplicados. Si un nombre figura en dos mesas, confirma ambas asignaciones con la organización antes de cambiar el listado.

El JSON completo será público y descargable. Incluye únicamente los nombres que los invitados necesitan reconocer y sus mesas. El buscador procesa las consultas en el navegador. Después del evento, retirar el archivo del sitio limita su exposición futura, aunque el historial de Git y las copias descargadas pueden conservarlo.

## Publicar y preparar el QR

Antes de subir el proyecto, guarda el Excel original fuera del repositorio. Actualmente está en `docs/data/`. Confirma con la organización que el listado y la foto del curso se pueden publicar.

1. Sube el proyecto a la rama `main` de un repositorio público llamado `gala-graduacion-2026`.
2. En **Settings → Pages**, selecciona **Deploy from a branch**, rama `main` y carpeta `/docs`.
3. Habilita **Enforce HTTPS** y abre la URL que muestra Pages. Normalmente será `https://<cuenta>.github.io/gala-graduacion-2026/`.
4. Genera un QR que apunte a esa URL. Escanéalo desde un teléfono con datos móviles y verifica que abra el buscador y muestre las mesas correctas antes de imprimirlo.
