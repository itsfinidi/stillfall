<div align="center">

# Stillfall · Llanura de espejos

**Un viaje de un solo botón por un mar que refleja el cielo.**

[![Jugar](https://img.shields.io/badge/Jugar-ahora-196879)](https://itsfinidi.github.io/stillfall/)
[![Idiomas](https://img.shields.io/badge/Español-English-88506d)](README.en.md)
![Motor](https://img.shields.io/badge/Canvas_2D-Web_Audio-313665)
![Dependencias](https://img.shields.io/badge/dependencias-0-313665)
[![Licencia](https://img.shields.io/badge/licencia-MIT-313665)](LICENSE)

[![Una ballena salta bajo la aurora sobre el salar](assets/aurora.png)](https://itsfinidi.github.io/stillfall/)

[Jugar en el navegador](https://itsfinidi.github.io/stillfall/) · [English](README.en.md)

</div>

Espera a que se acerque un círculo de luz. Salta justo antes de llegar y mantén pulsado para que la corriente llene la vela. Cuando vuelvas al agua, fíjate en la estela.

Puedes dejar que el viajero navegue solo en **modo ambiente**. La luz tarda 108 segundos en dar la vuelta al salar. El clima y los encuentros siguen otros ritmos.

| Durante el viaje | Qué buscar |
|---|---|
| 11 lugares | El tren sobre el agua, el molino y un pueblo encendido al anochecer. |
| 5 sucesos | Hay un eclipse. Para los otros cuatro, mira el cielo y el agua. |
| Sonido | La música cambia con la hora, la lluvia y el vuelo. Ajusta música y ambiente por separado. |
| Diario | Los hallazgos y ajustes se quedan en este navegador. Puedes jugar sin crear una cuenta. |

![La travesía durante el día](assets/travesia.png)

## Controles

| Acción | Teclado, ratón o pantalla táctil |
|---|---|
| Empezar o continuar | Botón, espacio, clic o toque |
| Saltar · planear · bajar | Pulsa brevemente · mantén · suelta |
| Pausar · silenciar · modo ambiente | `P` · `M` · `A` |
| Foto | `C` o cámara. Congela el viaje y guarda un PNG horizontal o vertical en Full HD. |
| Ajustes y diario | Idioma ES/EN, calidad, movimiento reducido, mezcla de audio y grabación WebM silenciosa si el navegador es compatible. |

## Ejecutar en local

Con Python 3, desde la raíz del proyecto:

```sh
python3 serve.py
```

Abre [127.0.0.1:8055](http://127.0.0.1:8055/). El juego dibuja y sintetiza el sonido en el dispositivo. Para activar el audio, interactúa con la página.

- [`?demo=1&clean=1`](https://itsfinidi.github.io/stillfall/?demo=1&clean=1): travesía automática sin controles visibles.
- `?view=reel&demo=1&clean=1&autorecord=20`: graba 20 segundos de vídeo en el navegador. La fluidez de la grabación depende del equipo.

## Contribuir

`vuelo.mjs` simula la vela; `oceano.mjs` organiza el viaje; `paisaje.mjs` compone las capas. `partitura.mjs` y `musica.mjs` generan el sonido. Si propones un cambio visual, indica el instante de la travesía y adjunta una captura en cada orientación. Comprueba el control con un solo botón y la opción de movimiento reducido.

[Licencia MIT](LICENSE) · finidi dev
