<div align="center">

# Stillfall · Mirror Plains

**A one-button journey across a sea that mirrors the sky.**

[![Play](https://img.shields.io/badge/Play-now-196879)](https://itsfinidi.github.io/stillfall/)
[![Languages](https://img.shields.io/badge/English-Español-88506d)](README.md)
![Engine](https://img.shields.io/badge/Canvas_2D-Web_Audio-313665)
![Dependencies](https://img.shields.io/badge/dependencies-0-313665)
[![License](https://img.shields.io/badge/license-MIT-313665)](LICENSE)

[![A whale breaches under the northern lights](assets/aurora.png)](https://itsfinidi.github.io/stillfall/)

[Play in your browser](https://itsfinidi.github.io/stillfall/) · [Español](README.md)

</div>

Watch for a ring of light on the water. Jump just before you reach it, then hold to catch the updraft. Look back at your wake when you land.

Choose **Ambient mode** to let the traveler sail on their own. A day lasts 108 seconds. The weather and wildlife keep their own time.

| Along the way | What to look for |
|---|---|
| 11 landmarks | A train crossing the water, a windmill and a village lighting up at dusk. |
| 5 wonders | One is an eclipse. Watch the sky and the water for the other four. |
| Sound | The score responds to daylight, rain and flight. Adjust music and ambience separately. |
| Journal | Discoveries and preferences stay in your browser. You can play without an account. |

![A daytime crossing](assets/travesia.png)

## Controls

| Action | Keyboard, mouse or touch |
|---|---|
| Begin or resume | Button, space, click or tap |
| Jump · glide · descend | Tap · hold · release |
| Pause · mute · ambient mode | `P` · `M` · `A` |
| Photo | `C` or camera. Freeze the scene and save a landscape or portrait Full HD PNG. |
| Settings and journal | English/Spanish, quality, reduced motion, audio mix and silent WebM recording in supported browsers. |

## Run locally

With Python 3, from the project root:

```sh
python3 serve.py
```

Open [127.0.0.1:8055](http://127.0.0.1:8055/). The game draws each frame and synthesizes sound on your device. Interact with the page to enable audio.

- [`?demo=1&clean=1`](https://itsfinidi.github.io/stillfall/?demo=1&clean=1): automated crossing with controls hidden.
- `?view=reel&demo=1&clean=1&autorecord=20`: record a 20-second clip in your browser. Recording frame rate depends on your device.

## Contributing

`vuelo.mjs` simulates the sail, `oceano.mjs` schedules encounters and `paisaje.mjs` draws the layers. `partitura.mjs` and `musica.mjs` generate sound. For visual changes, include the time of the encounter and a screenshot in each orientation. Check one-button play and reduced motion.

[MIT license](LICENSE) · finidi dev
