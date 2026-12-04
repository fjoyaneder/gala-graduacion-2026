# Smart Gallery · Diseño V2.2

Smart Gallery añade una pantalla dedicada para explorar una selección de recuerdos. En la demo, la tarjeta **Digital Experience → Nuestra galería → Ver recuerdos** se sitúa tras Memories y antes de la foto oficial. La portada y el QR siguen sirviendo como entrada a Seating y a Memories.

## Recorrido

1. **Ver recuerdos** abre el mosaico. La cabecera presenta un acceso de retorno a la tarjeta, el evento, el título y el total de recuerdos aprobados del catálogo consultado.
2. **Todos**, **Fotos** y **Videos** filtran sin recargar. **Ver más recuerdos** añade otra página. La etiqueta de demostración identifica las muestras sintéticas.
3. Al abrir una ficha, el diálogo muestra la foto o los controles nativos del video, la posición dentro de la selección cargada y la navegación entre elementos. Escape cierra el diálogo, las flechas cambian de recuerdo y un deslizamiento horizontal permite avanzar en fotos. El botón Ampliar alterna el zoom de las fotografías. Al cerrar se recuperan el foco y la posición de scroll.
4. Si llegan recuerdos, un botón informa la cantidad. El catálogo los incorpora cuando el invitado lo solicita, conserva el filtro y mantiene el visor independiente mientras está abierto.
5. **Compartir recuerdos** aparece antes del mosaico para evitar un recorrido largo en el teléfono. Usa el proveedor configurado de Memories. Si se ha seleccionado la simulación local de Memories, el enlace regresa a su tarjeta.

## Presentación y estados

El mosaico sitúa cada nueva ficha en la columna disponible de menor altura. Dos columnas en móviles, tres a partir de 43 rem, cuatro a partir de 62 rem y cinco a partir de 90 rem. Las proporciones provienen del catálogo y reservan espacio antes de descargar la miniatura. La base visual conserva el negro, el dorado champaña, Cormorant Garamond e Inter. Las tarjetas de video muestran un indicador y la duración verificable.

La carga reserva espacio mediante esqueletos. En vacío se muestra «Aún no hay recuerdos» y se mantiene el acceso a Memories. Ante error aparece **Reintentar**. El aviso **Sin conexión** conserva las fichas que ya se mostraban. Fuera de la demo, el acceso de portada queda oculto y la URL directa indica que la galería no está disponible.

Los controles tienen foco visible, etiquetas accesibles y áreas táctiles de 44 px. Se usa un diálogo modal nativo con restauración de foco. El visor conserva los controles de teclado nativos del video y detiene y descarga su fuente al cambiar de ficha o cerrar. Las transiciones de color respetan la preferencia de movimiento reducido.
