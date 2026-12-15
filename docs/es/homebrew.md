# Iconos, interacciones y orden de la primera noche

[BOTC Script Tool · Guías](https://botc.letshare.fun/docs/es/homebrew/)

En BOTC Script Tool de Onion puedes subir un icono, crear o editar interacciones personalizadas y ajustar el orden de la primera noche sin escribir JSON. Prueba las tres funciones con el Archivero, un personaje inventado para este ejercicio.

## Añade al Archivero

Usa una copia de [Ravenswood](https://botc.letshare.fun/examples/es/). En la [biblioteca](https://botc.letshare.fun/docs/es/characters/), crea un Aldeano llamado Archivero con el ID my_archivist. Escribe la habilidad «Empiezas sabiendo cuántos Aldeanos hay en juego». Puedes subir un icono propio de hasta 2 MB.

## Prueba el ejemplo completo

[Descarga el JSON de práctica en inglés](https://botc.letshare.fun/examples/archivist.json) e impórtalo. El Archivero aparece como Archivist y usa provisionalmente el icono del Bibliotecario. Abre el personaje y arrastra tu PNG. Si no puedes editar, desactiva la lectura exclusiva de ID oficiales. El archivo ya incluye la interacción del paso siguiente. Puedes editarla sin añadir otra.

[Ver la interacción del Archivero con el Chef](https://botc.letshare.fun/?lang=es#/repo/preview?json=%2Fexamples%2Farchivist.json)

## Prueba una interacción

El Chef ya está en el ejemplo. Añade una regla especial, elige una interacción personalizada y selecciona al Archivero y al Chef. Escribe «Si ambos están en juego, el Archivero conoce en su lugar la cantidad de Forasteros». Márcala como regla de prueba y [comprueba si se repite](https://botc.letshare.fun/docs/es/custom-jinx/) en ambas tarjetas.

## Revisa la primera noche

Asigna al Archivero un valor positivo para la primera noche y 0 para las demás. Añade el recordatorio «Comprueba si el Chef está en juego antes de mostrar el número». En la [hoja del narrador](https://botc.letshare.fun/docs/es/night-order/) debe aparecer solo la primera noche.

[Exporta el JSON original](https://botc.letshare.fun/docs/es/export-json/) y abre la copia para verificar el ID y la interacción. Imprime una hoja de prueba para comprobar que no se corta el texto.
