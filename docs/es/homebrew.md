# Prueba un guion con personajes propios

[BOTC Script Tool · Guías](https://botc.letshare.fun/docs/es/homebrew/)

Con BOTC Script Tool puedes crear un personaje, describir una interacción y revisar las instrucciones del narrador. El Archivero y la regla de esta guía se inventaron para la prueba.

## Añade al Archivero

Usa una copia de [Ravenswood](https://botc.letshare.fun/examples/es/). En la [biblioteca](https://botc.letshare.fun/docs/es/characters/), crea un Aldeano llamado Archivero con el ID my_archivist. Escribe la habilidad «Empiezas sabiendo cuántos Aldeanos hay en juego». Puedes subir un icono propio de hasta 2 MB.

## Prueba una interacción

El Chef ya está en el ejemplo. Añade una regla especial, elige una interacción personalizada y selecciona al Archivero y al Chef. Escribe «Si ambos están en juego, el Archivero conoce en su lugar la cantidad de Forasteros». Márcala como regla de prueba y [comprueba si se repite](https://botc.letshare.fun/docs/es/custom-jinx/) en ambas tarjetas.

## Revisa la primera noche

Asigna al Archivero un valor positivo para la primera noche y 0 para las demás. Añade el recordatorio «Comprueba si el Chef está en juego antes de mostrar el número». En la [hoja del narrador](https://botc.letshare.fun/docs/es/night-order/) debe aparecer solo la primera noche.

[Exporta el JSON original](https://botc.letshare.fun/docs/es/export-json/) y abre la copia para verificar el ID y la interacción. Imprime una hoja de prueba para comprobar que no se corta el texto.
