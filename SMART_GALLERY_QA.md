# Smart Gallery · QA V2.2

Se ejecutó una prueba local en Firefox headless mediante WebDriver, con archivos sintéticos servidos por HTTP en loopback. El banco de pruebas y las capturas están en `/tmp/eventflow-smart-gallery.QFIVgp/`. No hubo lecturas, reproducciones ni escrituras contra activos de Drive.

## Resultados por escenario

| ID | Resultado |
|---|---|
| SG-01, SG-02 | Pasó. La tarjeta aparece con la demo explícita, abre la galería y el retorno regresa a la tarjeta |
| SG-03–SG-05 | Pasó. Mosaico con proporciones variadas en vertical y horizontal, apertura de imagen en el visor |
| SG-06, SG-07 | Pasó. Los filtros separan fotos y videos en la selección cargada y mantienen el estado al incorporar novedades |
| SG-08–SG-10 | Pasó. Apertura, flecha de teclado, gesto sintético, zoom y cierre mediante botón. Quedan pendientes Escape con lector de pantalla y gestos físicos |
| SG-11, SG-12 | Pasó. Reproducción WebM VP8 con controles y sin autoplay, liberación de la fuente al cerrar y mensaje al fallar la fuente de prueba. MOV y HEVC quedan pendientes |
| SG-13, SG-14 | Pasó. Miniaturas con carga perezosa, 24 fichas iniciales y segunda página con el resto del catálogo. No se midió el costo de decodificación en un teléfono |
| SG-15, SG-16 | Pasó. Aparece el aviso de nuevos recuerdos con el sondeo demo adelantado. Las fichas se incorporan al pulsarlo y se conserva el filtro. El servicio en vivo está pendiente |
| SG-17 | Pasó. Se restablecen foco y scroll al cerrar el visor |
| SG-18–SG-20 | Pasó. Vacío, carga diferida, error con Reintentar y aviso sin conexión. Un evento offline simulado conservó la cuadrícula ya renderizada. Queda la prueba con desconexión física |
| SG-21, SG-22 | Pasó en demo. El adaptador excluye registros sintéticos pendientes, rechazados y ocultos. Moderación y revocación en servicio real pendientes |
| SG-23, SG-24 | Pasó la protección de demo. Una URL con el parámetro fuera de los hostnames permitidos no mostró la galería. Autorización real de multimedia pendiente |
| SG-25 | Pasó. El CTA apunta al proveedor existente de Apps Script. La integración de carga real no se ejecutó |
| SG-26, SG-27 | Pasó el acceso de Memories al modo demo y la consulta de Seating sin coincidencias. No se realizó una carga real de regresión |
| SG-28, SG-29 | QR, permisos de Drive y código de Apps Script quedaron fuera del cambio. Escaneo físico y auditoría de permisos productivos pendientes |
| SG-30 | Pendiente. Se requiere catálogo autorizado y un inventario histórico idempotente |

En anchos de 320, 375, 390, 414 y 430 px se observaron dos columnas. A 768 px se observaron tres, a 1024 px cuatro y a 1440 y 1920 px cinco. Ningún ancho mostró desbordamiento horizontal en la página de galería.

## Evidencia del navegador

- `01-acceso.png` · tarjeta de entrada sin mostrar información de invitados.
- `02-galeria-movil.png` y `03-galeria-escritorio.png` · mosaico renderizado.
- `04-visor.png` y `05-video.png` · foto en visor y reproducción.
- `06-vacio.png` y `07-carga.png` · estados vacío y de carga.

## Pendientes y salida

Probar Safari iOS, Chrome Android, Chrome y Safari de escritorio. Verificar lector de pantalla, Escape, gestos reales, red móvil y Web Vitals. Antes de usar recuerdos reales, ensayar sesión por evento, revocación, moderación, derivados, compatibilidad de video, cuotas, concurrencia y presupuesto.

**GO para demostración local. NO-GO para exhibir recuerdos reales** hasta contar con un servicio autenticado, autorización de exhibición, moderación operativa y pruebas de entrega. Cualquier piloto de distribución que implique costos o permisos requiere aprobación previa.
