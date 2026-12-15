# quick-start | Tu primer guion
Practica con siete personajes y convierte un ejemplo JSON en una hoja lista para imprimir.

## Copia el ejemplo
[Abre el editor](/?lang=es). Si ya tienes un guion, expórtalo primero. Sustituye el contenido del campo JSON por el ejemplo. Esta selección sirve para practicar la maquetación.

~~~json
{{ravenswood}}
~~~

[Compara el JSON con el PDF y el PNG](/examples/es/)

## Genera la hoja
Pulsa **Generar guion** y busca Ravenswood debajo del editor. Verás cuatro Aldeanos, un Forastero, un Esbirro y un Demonio. Haz doble clic en el título, escribe otro nombre y guarda.

[![Ejemplo de JSON y botón Generar guion](/manual/es-editor.png)](/manual/es-editor.png)

## Conserva dos archivos
Elige **Exportar JSON → JSON original** para futuras ediciones. Pulsa **Exportar PDF**, revisa las páginas y guarda como PDF al imprimir. Para compartir en un chat, [descarga una imagen](../print-pdf/).

# import-json | Importar y sincronizar JSON
Pega texto, carga un archivo o sincroniza los cambios con una copia local.

## Importar una vez
Arrastra un archivo .json al editor o elige **Subir JSON → Subida sencilla**. Al pegar texto, incluye los corchetes exteriores y omite las marcas de bloque de código. Revisa el contenido y pulsa **Generar guion**.

[![Carga sencilla y sincronización de archivos](/manual/es-upload.png)](/manual/es-upload.png)

## Editar un archivo local
En un navegador compatible elige **Subir JSON → Sincronización de archivos**. Permite la lectura y escritura de una copia. Con el aviso de sincronización activo, los cambios pueden escribirse en el archivo y el editor recibe cambios externos. Guarda con Ctrl+S. Detén la sincronización antes de cambiar de guion.

## Corregir el formato
Usa una lista entre corchetes, comillas dobles y ninguna coma tras el último elemento. Pulsa **Formatear**. Asigna un ID distinto a cada personaje propio y vuelve a generar. [Prueba el ejemplo](../quick-start/).

# repository | Buscar y adaptar guiones
Encuentra un guion en el repositorio, edita una copia o imprime la lista de personajes.

## Buscar por categoría
En el [repositorio](/?lang=es#/repo) elige guiones oficiales, mixtos o personalizados. Busca por nombre en inglés o chino o por autor. Prueba Trouble Brewing entre los oficiales. Si no aparece un guion, cambia de categoría.

## Trabajar con una copia
Abre la tarjeta. Arriba puedes activar dos páginas, imprimir o descargar el JSON. Para editar, descarga el JSON, vuelve al editor y usa **Subir JSON**. Cambia el título para distinguir la copia.

## Consultar todos los personajes
Abre la [lista de personajes](/?lang=es#/all-characters), despliega el resumen por equipo y cambia de idioma para comparar nombres. Imprime desde la barra superior. Para añadir personajes al guion, usa la biblioteca del editor.

# characters | Personajes e iconos
Añade o sustituye personajes, sube iconos y edita habilidades y recordatorios.

## Elegir personajes
Tras generar el guion, pulsa **+** abajo a la derecha. Filtra por equipo, busca por nombre o habilidad y añade la selección. Arrastra las tarjetas dentro del equipo para ordenarlas. El menú de cada tarjeta permite sustituir, eliminar o copiar su JSON.

## Crear un personaje
En la biblioteca elige crear un personaje personalizado. Haz doble clic en la tarjeta y escribe nombre, equipo, habilidad y un ID único como my_archivist. Pulsa Intro tras cada recordatorio. Ajusta el [orden nocturno](../night-order/) y guarda.
Pulsa el título de un equipo, escribe el texto que quieras mostrar y pulsa Intro. En el editor del personaje, usa negrita, colores o listas para destacar partes de la habilidad y revisa la vista previa.

[![Habilidad, ID, recordatorios e interacciones en el editor](/manual/es-character.png)](/manual/es-character.png)

## Cambiar el icono
Introduce una URL de imagen o arrastra una imagen de hasta 2 MB al editor del personaje. Si no puedes editarlo, desactiva la opción de interpretar solo los ID oficiales debajo del campo JSON.

# custom-jinx | Interacciones y reglas
Explica una interacción entre dos personajes, una regla global o un estado.

## Añadir una interacción
Incluye ambos personajes en el guion. Pulsa **Añadir regla especial**, selecciona la interacción personalizada y confirma. Elige dos personajes distintos. Describe la condición, a quién afecta y el resultado en al menos un idioma. Guarda los cambios.

[![Opciones de regla especial, estado e interacción](/manual/es-rules.png)](/manual/es-rules.png)

## Revisar los jinxes
Abre el editor del personaje para revisar, editar o borrar interacciones personalizadas. Activa la opción de ocultar duplicados para mostrar la regla en una sola tarjeta. En el modo de dos páginas, comprueba también la segunda hoja.

## Explicar una regla general
Elige **Regla especial** para añadir un pergamino con título y texto o usar una plantilla. Elige **Regla de estado** para explicar efectos como el veneno. Haz doble clic en el texto para editarlo y arrastra el borde para darle espacio.

# night-order | Orden nocturno
Configura por separado la primera noche y las demás y prepara la hoja del narrador.

## Cambiar la posición
Arrastra el icono del personaje en la columna nocturna. Para una posición precisa, haz doble clic en su tarjeta y ajusta el número de la primera noche o de las demás. El valor 0 indica que no actúa en esa columna. Guarda y comprueba el orden.

## Escribir recordatorios
Si solo actúa la primera noche, usa una posición positiva y un recordatorio para esa noche y 0 para el resto. Para acciones recurrentes, completa ambas columnas. Las noches posteriores comparten una secuencia.

## Hoja del narrador
Activa la hoja del orden nocturno bajo el editor. Ajusta el diseño en los ajustes de exportación y revisa las dos columnas de la hoja adicional. Funciona independientemente del modo de dos páginas. Exclúyela de las copias para jugadores.

# layout | Composición y páginas
Mueve títulos, créditos, pergaminos e imágenes y distribuye un guion largo en dos páginas.

## Mover y redimensionar
Haz doble clic en el título para cambiar el texto, subtítulo, imagen o número de jugadores. Edita el autor del mismo modo. Arrastra el contenido para moverlo o los bordes y esquinas para cambiar el tamaño. Aumenta la altura de la cabecera si tapa la primera tarjeta.

## Añadir o recuperar elementos
Usa **+** arriba o abajo para añadir imágenes, reglas o explicaciones. Abre el menú contextual con el botón derecho o el botón de más opciones. Restablece la posición y el tamaño sin borrar el contenido. Recupera los retratos ocultos desde el menú superior.

## Usar dos páginas
Activa el modo de dos páginas para pasar las interacciones, los Fabulosos y los Viajeros a la segunda hoja. Revisa el título y el pie de página. Para una sola hoja, desactiva el modo y comprueba la vista previa A4.

# themes | Temas, fondos y fuentes
Personaliza el papel, las columnas nocturnas, los tipos de letra y los espacios.

## Buscar un ajuste
Abre **Ajustes de exportación PDF**. Busca un ajuste o fija el panel para comprobar los cambios. Elige un tema de fondo, como Sakura o Navidad. Comprueba el contraste del texto en el papel y las columnas laterales.

## Usar tus recursos
Elige la carga personalizada y cambia el fondo principal o nocturno. En los ajustes de fuentes, añade una fuente personalizada con nombre y un archivo TTF, OTF, WOFF o WOFF2 de hasta 15 MB. Selecciónala y revisa los saltos de línea.

## Ajustar habilidades largas
Ajusta el tamaño del icono, la separación de tarjetas y el espacio del texto antes de reducir la escala A4. Guarda las imágenes y fuentes originales si cambias de dispositivo. Haz una copia del guion antes de restablecer todos los ajustes.

# export-json | Formatos de JSON
Elige entre seguir editando, fijar el idioma actual o permitir que otros cambien de idioma.

## Conservar los cambios
Elige **Exportar JSON → JSON original** o copia el JSON original al portapapeles. La exportación utiliza los datos actuales y elimina las etiquetas HTML. Conserva el archivo inicial por separado si necesitas una copia exacta.

[![Opciones de exportación JSON](/manual/es-export.png)](/manual/es-export.png)

## ¿Cómo paso un guion del inglés al español?
[Importa el JSON](../import-json/) en BOTC Script Tool, cambia el idioma a español y elige **JSON completo** al exportar. Los personajes oficiales reconocidos por su ID reciben sus textos en español. Los personajes propios no reconocidos conservan el texto original y puedes [editarlo a mano](../characters/). Guarda antes una copia de las habilidades oficiales que hayas modificado.

Practica con el [ejemplo de Ravenswood](/examples/es/). Comprueba los nombres y las habilidades en español antes de [guardar la hoja de los jugadores en PDF A4](../print-pdf/).

## Cambiar de idioma después
Elige la opción de solo ID oficiales. Los personajes reconocidos se reducen a sus ID y los demás mantienen sus datos. Prueba a importar en otro idioma. Para conservar el aspecto, adjunta un [PDF o una imagen](../print-pdf/).

[Compara las hojas en tres idiomas](../translate-script/).

# print-pdf | Imprimir y guardar PDF
Comprueba la escala A4 y descarga un PDF, un PNG o un ZIP con todas las páginas.

## Vista previa A4
Revisa el título, el último personaje y el pie de cada página. Reduce la escala de exportación o activa dos páginas si el contenido se sale. Si faltan imágenes, sustitúyelas y vuelve a intentarlo.
La lupa solo cambia la vista previa. Para cambiar el resultado, ajusta la escala de exportación A4 entre el 25 % y el 85 % (54 % por defecto). Cada página mide 2480 × 3508 píxeles. Las URL públicas restringidas pueden enviarse a un proxy de imágenes.

[![Vista previa A4, escala de exportación e impresión](/manual/es-print.png)](/manual/es-print.png)

## Imprimir o guardar
1. Pulsa **Exportar PDF**, revisa las páginas y elige imprimir o guardar como PDF. Permite la ventana de impresión.
2. Elige impresora o Guardar como PDF. Selecciona A4 vertical, sin márgenes y escala del 100 % en el navegador. Esta escala es independiente de la del editor.
3. Revisa el intervalo de páginas y excluye la hoja del narrador de las copias para jugadores.

## Descargar imágenes
Pulsa **Exportar imagen**. Selecciona la página y descarga el PNG. Para varias páginas, descarga todo en ZIP y extrae los archivos numerados antes de enviarlos.

# cloud | Nube y enlaces
Guarda y abre guiones en otros dispositivos o comparte una vista previa.

## Guardar y cargar
Puedes editar y exportar sin cuenta. Inicia sesión con GitHub y pulsa Ctrl+S en el editor para guardar en la nube. Abre **Nube** y busca el título. Guarda el trabajo actual antes de abrir otro guion. Descarga una copia antes de borrar una entrada.

## Enviar un enlace
Elige **Compartir guion**, inicia sesión y crea un enlace. Quien lo reciba podrá ver el guion, descargar el JSON o imprimir. Revisa nombres y textos antes de compartir y crea otro enlace si haces cambios.

## Trabajar en local
Cierra la sesión y usa la subida sencilla y la exportación JSON. La sincronización escribe en el archivo elegido. Al guardar en la nube o compartir se suben los datos del guion. Las consultas de IA envían contenido al proveedor.

# assistant | Narrador con IA
Configura un modelo, consulta reglas con capturas y revisa los cambios propuestos.

## Conectar el modelo
Pulsa el libro abajo a la izquierda y abre la configuración de API. Elige proveedor y modelo, introduce la clave y comprueba la URL base si usas un servicio propio. La prueba puede tener coste. La clave se guarda en este navegador. Subir la configuración sustituye la copia en la nube.

## Preguntar por una regla
En el modo de preguntas, indica los personajes y formula una duda concreta. Comprueba las fuentes enlazadas. Pega o arrastra una captura si el modelo admite imágenes. El proveedor recibirá mensajes e imágenes. Evita incluir claves en capturas.

## Revisar cambios
En el modo de edición, prueba «Enumera las interacciones sin cambiar nada». Solicita después un cambio concreto. Revisa los parámetros antes de aceptar o rechazar. Puedes detener la respuesta, repetirla o borrar el historial local.

# faq | Preguntas frecuentes
Corrige personajes inesperados, imágenes ausentes, páginas adicionales y errores al guardar.

## ¿Por qué cambió un personaje?
Comprueba si hay ID duplicados, sobre todo tras cambiar nombres oficiales. Desactiva la lectura exclusiva de ID oficiales para personalizar habilidades. [Revisa el JSON](../import-json/) antes de importarlo. Cambiar de idioma no traduce los textos propios.

## ¿Por qué falta una imagen o sobra una página?
Revisa por separado los controles de dos páginas y de la hoja del narrador. Reduce la escala A4 si se corta el final. Si falla una imagen externa, sube un archivo local y vuelve a intentarlo. [Ver ajustes de impresión](../print-pdf/).

## ¿Cómo empezar de nuevo?
[Exporta el JSON original](../export-json/) y detén la sincronización. Limpiar permite empezar otro guion. Restablecer todos los ajustes borra también datos y recursos personalizados. Importa la copia para recuperar el trabajo y revisa fuentes y fondos.

## ¿Es el editor oficial?
[BOTC Script Tool](/?lang=es) es un proyecto independiente de Onion. Puedes importar un JSON del [editor oficial](https://script.bloodontheclocktower.com/) y cambiar aquí el diseño. [Compara las herramientas](../choose-a-tool/).

## ¿Por qué algunos personajes siguen en inglés?
Importa el [ejemplo del Archivero](/examples/archivist.json) y cambia el idioma a español. Los personajes oficiales se identifican por su ID. El personaje propio Archivist conserva sus textos. Traduce su habilidad, recordatorio e interacción antes de [exportar el JSON completo](../export-json/).

[Compara las hojas en tres idiomas](../translate-script/).

## ¿Cómo imprimo solo las hojas de los jugadores?
Revisa la vista previa y selecciona las páginas de los jugadores en el diálogo de impresión. En el [ejemplo de dos páginas](/examples/es/) basta la primera. Los guiones largos pueden ocupar varias.

## ¿Se conserva el diseño al compartir el JSON?
Las fuentes, los fondos y los ajustes pueden variar. Envía el JSON para editar y adjunta un [PDF o PNG](../print-pdf/) para conservar el diseño.

# choose-a-tool | ¿Qué editor de guiones de BOTC elijo?
Para elegir personajes oficiales, empieza con la herramienta de The Pandemonium Institute. Para personalizar el diseño, las interacciones o el orden nocturno, abre el JSON en BOTC Script Tool, un editor independiente de Onion.

## Elige según tu objetivo
| Objetivo | Primer paso |
| --- | --- |
| Crear y compartir una lista de personajes oficiales | Elige los personajes en la [herramienta oficial](https://script.bloodontheclocktower.com/) y descarga el JSON o copia el enlace del guion. |
| Imprimir a color en A4 | Abre el mismo JSON en [BOTC Script Tool](/?lang=es). Ajusta el fondo, las fuentes y el espaciado. [Consulta la muestra](/examples/es/). |
| Usar un guion en inglés con un grupo que juega en español | [Compara las hojas](../translate-script/). Los personajes oficiales se traducen por ID. Traduce los textos propios a mano. |
| Probar una interacción entre personajes propios | [Prueba el ejemplo del Archivero](../homebrew/), cambia el icono, [escribe la interacción](../custom-jinx/) y crea un recordatorio para la primera noche. |
| Imprimir una hoja privada para el narrador | [Configura la primera noche y las demás](../night-order/) e imprime solo la página del narrador. |

## Importa el guion de la herramienta oficial
1. Pulsa **Download JSON** en la herramienta oficial. Guarda una copia del original.
2. En BOTC Script Tool, sube el JSON con la opción de carga simple. Pulsa **Generar guion** y comprueba el título y la cantidad de personajes.
3. [Ajusta el diseño](../themes/) y guarda el PDF para imprimir. Para seguir editando, conserva el [JSON original](../export-json/), tus imágenes y tus fuentes.

El [esquema JSON oficial](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json) explica los ID de personajes. El mismo JSON admite distintos diseños. Al cambiar de editor, comprueba los textos y las ilustraciones. Para conservar la presentación, comparte también el PDF.

## ¿Qué puedo hacer gratis y sin cuenta?
Editar, previsualizar, descargar PNG y JSON e imprimir es gratis y no requiere cuenta. [Guardar en la nube y crear enlaces](../cloud/) requiere iniciar sesión. El [narrador con IA](../assistant/) envía consultas al proveedor que elijas y puede generar costes.

# examples | Del JSON de BOTC al guion impreso en A4
Ravenswood es un ejemplo de maquetación con siete personajes. Compara el JSON con la hoja de jugadores y el orden nocturno del narrador. Los archivos se generaron con BOTC Script Tool en inglés.

## Descarga los archivos
[Compara las hojas en español, inglés y chino](/docs/es/translate-script/).

[Guion JSON](/examples/ravenswood.json) · [PNG para jugadores, 6,3 MB](/examples/ravenswood.png) · [PDF de dos páginas, 11,2 MB](/examples/ravenswood.pdf)

[![Ravenswood con cuatro Aldeanos, un Forastero, un Esbirro y un Demonio a la izquierda y las dos columnas del orden nocturno a la derecha](/manual/ravenswood.png)](/manual/ravenswood.png)

El PNG mide 2480 × 3508 píxeles. La primera página del PDF es para los jugadores y la segunda para el narrador. En la segunda, Washerwoman aparece solo en la primera noche y Monk solo en las demás.

## Reproduce el resultado
1. [Abre la vista previa en español](/?lang=es#/repo/preview?json=%2Fexamples%2Fravenswood.json) o pega el [JSON de ejemplo](/docs/es/quick-start/) en el editor. Para reproducir la muestra en inglés, elige English y conserva el tema inicial. Comprueba que aparezcan los siete personajes.
2. Desactiva el modo de dos páginas y activa la [hoja del narrador](/docs/es/night-order/). Usa una escala A4 del **75 %** para este guion corto y una escala del **100 %** al imprimir en el navegador.
3. Abre [Exportar PDF](/docs/es/print-pdf/) y revisa ambas páginas. Para los jugadores imprime solo la primera. Si añades personajes y se corta la última línea, reduce la escala del editor.

## ¿Qué cambia al editar el JSON?
Cambia el nombre del guion en los metadatos y vuelve a generarlo. Comprueba el título. Un ID oficial como «chef» se muestra en el idioma del editor. Para conservar la tipografía y el diseño, comparte el PDF o el PNG junto al JSON.

# homebrew | Iconos, interacciones y orden de la primera noche
En BOTC Script Tool de Onion puedes subir un icono, crear o editar interacciones personalizadas y ajustar el orden de la primera noche sin escribir JSON. Prueba las tres funciones con el Archivero, un personaje inventado para este ejercicio.

## Añade al Archivero
Usa una copia de [Ravenswood](/examples/es/). En la [biblioteca](../characters/), crea un Aldeano llamado Archivero con el ID my_archivist. Escribe la habilidad «Empiezas sabiendo cuántos Aldeanos hay en juego». Puedes subir un icono propio de hasta 2 MB.

## Prueba el ejemplo completo
[Descarga el JSON de práctica en inglés](/examples/archivist.json) e impórtalo. El Archivero aparece como Archivist y usa provisionalmente el icono del Bibliotecario. Abre el personaje y arrastra tu PNG. Si no puedes editar, desactiva la lectura exclusiva de ID oficiales. El archivo ya incluye la interacción del paso siguiente. Puedes editarla sin añadir otra.

[Ver la interacción del Archivero con el Chef](/?lang=es#/repo/preview?json=%2Fexamples%2Farchivist.json)

## Prueba una interacción
El Chef ya está en el ejemplo. Añade una regla especial, elige una interacción personalizada y selecciona al Archivero y al Chef. Escribe «Si ambos están en juego, el Archivero conoce en su lugar la cantidad de Forasteros». Márcala como regla de prueba y [comprueba si se repite](../custom-jinx/) en ambas tarjetas.

## Revisa la primera noche
Asigna al Archivero un valor positivo para la primera noche y 0 para las demás. Añade el recordatorio «Comprueba si el Chef está en juego antes de mostrar el número». En la [hoja del narrador](../night-order/) debe aparecer solo la primera noche.

[Exporta el JSON original](../export-json/) y abre la copia para verificar el ID y la interacción. Imprime una hoja de prueba para comprobar que no se corta el texto.

# translate-script | Cómo traducir un guion de BOTC al español e imprimirlo
BOTC Script Tool de Onion recupera los nombres y las habilidades en español a partir de los ID oficiales. Importa el JSON, cambia el idioma y revisa los textos propios antes de imprimir.

## Un archivo, tres idiomas
[Descarga el JSON de Ravenswood](/examples/ravenswood.json) o [abre la vista previa en español](/?lang=es#/repo/preview?json=%2Fexamples%2Fravenswood.json). Los tres PDF se generaron a partir de los mismos siete personajes de práctica. Cada archivo ocupa unos 11 MB.

[PDF en español](/examples/ravenswood-es.pdf) · [PDF en inglés](/examples/ravenswood.pdf) · [PDF en chino](/examples/ravenswood-zh-cn.pdf)

[![Ravenswood en español con la hoja de jugadores a la izquierda y el orden nocturno a la derecha](/manual/ravenswood-es.png)](/manual/ravenswood-es.png)

## Comprueba los personajes y el orden nocturno
1. Guarda una copia del guion actual. Abre el [editor en español](/?lang=es), importa el JSON y genera el guion.
2. Busca el ID washerwoman. Se muestra como Lavandera, Washerwoman o 洗衣妇 según el idioma. Comprueba su habilidad. El título sigue siendo Ravenswood.
3. Desactiva el modo de dos páginas y activa la [hoja del narrador](../night-order/). La Lavandera aparece solo la primera noche y el Monje solo las demás.

## ¿Qué pasa con los personajes propios?
Importa el [ejemplo del Archivero](/examples/archivist.json). El personaje propio my_archivist conserva el nombre Archivist. Traduce a mano su habilidad, su recordatorio y [la interacción con el Chef](../homebrew/). Si has cambiado habilidades oficiales, compáralas con la copia antes de usar el texto oficial.

## Elige el formato
Para estos siete personajes, usa **75 %** en la exportación A4 y **100 %** al imprimir desde el navegador. Comprueba la última línea, imprime la primera página para los jugadores y reserva la segunda para el narrador. El [JSON completo](../export-json/) incluye los textos localizados. Elige solo ID oficiales para que otro grupo pueda cambiar de idioma.
