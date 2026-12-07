# SuperManager ACB: 34 jornadas, Puntuación y BrokerBasket

## Publicación
Extrae este ZIP y sube `index.html` y `data.json` a la raíz de tu repositorio GitHub. Conecta el repositorio con Netlify (directorio de publicación `.` y sin comando de compilación).

## Estructura del Excel
- Primera hoja **Puntuación**: puntuaciones. Se admite una fila de título antes de las cabeceras. Cabeceras `Usuario`, `Equipo`, `Total` (opcional), `J1`, `J2` ... `J34`.
- Segunda hoja llamada **BrokerBasket**: se admite una fila de título antes de las cabeceras. Cabeceras `Usuario`, `Equipo`, `J1`, `J2` ... `J34`. Cada celda es la valoración total del equipo en esa jornada, **no** la variación ni un importe a sumar.
- Si aún no tienes los datos de BrokerBasket, la web muestra un aviso en esa pestaña. No inventa valores.

## Actualizaciones
Tras añadir una jornada, ejecuta `python build.py SuperManagerACB.xlsx` en la carpeta de la web (requiere Python con `openpyxl`). Sube el `data.json` resultante a GitHub. Netlify actualizará la página.

## Reglas
- Temporada: 34 jornadas. El selector muestra solo jornadas con datos.
- Puntuación: clasificación acumulada de J1 hasta la jornada seleccionada.
- BrokerBasket: clasificación por valoración de **esa jornada**, sin sumar jornadas.
- Ambas pestañas permiten revisar jornadas anteriores, evolución y estadísticas.
- En BrokerBasket, las jornadas lideradas cuentan cada vez que un equipo tuvo la valoración máxima, incluidos empates.
- Los valores ausentes no se tratan como cero.
