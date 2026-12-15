# Cómo traducir un guion de BOTC al español e imprimirlo

[BOTC Script Tool · Guías](https://botc.letshare.fun/docs/es/translate-script/)

BOTC Script Tool de Onion recupera los nombres y las habilidades en español a partir de los ID oficiales. Importa el JSON, cambia el idioma y revisa los textos propios antes de imprimir.

## Un archivo, tres idiomas

[Descarga el JSON de Ravenswood](https://botc.letshare.fun/examples/ravenswood.json) o [abre la vista previa en español](https://botc.letshare.fun/?lang=es#/repo/preview?json=%2Fexamples%2Fravenswood.json). Los tres PDF se generaron a partir de los mismos siete personajes de práctica. Cada archivo ocupa unos 11 MB.

[PDF en español](https://botc.letshare.fun/examples/ravenswood-es.pdf) · [PDF en inglés](https://botc.letshare.fun/examples/ravenswood.pdf) · [PDF en chino](https://botc.letshare.fun/examples/ravenswood-zh-cn.pdf)

[![Ravenswood en español con la hoja de jugadores a la izquierda y el orden nocturno a la derecha](https://botc.letshare.fun/manual/ravenswood-es.png)](https://botc.letshare.fun/manual/ravenswood-es.png)

## Comprueba los personajes y el orden nocturno

1. Guarda una copia del guion actual. Abre el [editor en español](https://botc.letshare.fun/?lang=es), importa el JSON y genera el guion.
2. Busca el ID washerwoman. Se muestra como Lavandera, Washerwoman o 洗衣妇 según el idioma. Comprueba su habilidad. El título sigue siendo Ravenswood.
3. Desactiva el modo de dos páginas y activa la [hoja del narrador](https://botc.letshare.fun/docs/es/night-order/). La Lavandera aparece solo la primera noche y el Monje solo las demás.

## ¿Qué pasa con los personajes propios?

Importa el [ejemplo del Archivero](https://botc.letshare.fun/examples/archivist.json). El personaje propio my_archivist conserva el nombre Archivist. Traduce a mano su habilidad, su recordatorio y [la interacción con el Chef](https://botc.letshare.fun/docs/es/homebrew/). Si has cambiado habilidades oficiales, compáralas con la copia antes de usar el texto oficial.

## Elige el formato

Para estos siete personajes, usa **75 %** en la exportación A4 y **100 %** al imprimir desde el navegador. Comprueba la última línea, imprime la primera página para los jugadores y reserva la segunda para el narrador. El [JSON completo](https://botc.letshare.fun/docs/es/export-json/) incluye los textos localizados. Elige solo ID oficiales para que otro grupo pueda cambiar de idioma.
