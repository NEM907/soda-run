# Soda Run

**Three stages. Six stars. One angry fridge.**

I built a robot that opens the fridge and brings a soda to my desk. For the arcade on [my portfolio](https://nathanmartin.dev), I gave the fridge a chance to fight back.

Soda Run is a standalone pixel art game written in TypeScript. Everything you see and hear comes from code, including the skyline, sprites, lettering and four-channel soundtrack. The whole game builds into one HTML file you can play offline.

![Soda Run title screen with a delivery robot and a hovering fridge against the St. Louis skyline](docs/soda-run.png)

## Play

If you have the built game, open the HTML file in a browser and select **Start run**. Sound starts muted. Turn it on with the speaker button.

To run from source, install Node.js 22 or newer and run these commands in the project folder.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:4173/). To make a portable copy, run `npm run build` and take just `dist/index.html`. You can rename it or serve it on any static host. Keep the license comment in the file.

| Action            | Keyboard             | Touch                                |
| ----------------- | -------------------- | ------------------------------------ |
| Jump              | Space, W or Up       | Tap Jump or the game screen          |
| Double jump       | Jump again in midair | Tap again before landing             |
| Dash              | Shift, X, D or Right | Tap Dash                             |
| Choose an upgrade | 1 or 2               | Tap an upgrade                       |
| Pause or resume   | P                    | Tap pause or Resume                  |
| Full screen       | F                    | Tap the expand icon, where supported |

Your best score stays in this browser when local storage is available. If storage is blocked, the score lasts until you close or reload the page. The game never contacts the portfolio leaderboard.

## The run

| Arch City                                                                      | Neon Alley                                                                          | Fridge Fight                                                                      |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![Jumping over spikes near the Arch](docs/arch-city.png)                       | ![Racing drones in the rain](docs/neon-alley.png)                                   | ![A fridge fires a red shot in orbit](docs/fridge-fight.png)                      |
| Jump over spikes. Dash through bots. Save your second jump for the high stars. | Keep your chain going to fill the fizz meter. Sugar rush gives you a 5× multiplier. | Dash into red shots to send them back. Jump over ice and lasers. Six returns win. |

Each of the first two stages ends with a choice of upgrades. If you get knocked out later, **Retry stage** restores your checkpoint. **Restart** takes you back to Arch City.

## How it works

The simulation advances in fixed 1/120-second steps. Rendering runs at the browser's refresh rate. That separation lets the tests play an entire run without a canvas or a sound device.

| File                                                                                               | What to explore                                                                              |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [src/run.ts](src/run.ts)                                                                           | Movement, collision detection, course patterns, checkpoints and the fridge's attack sequence |
| [src/arcade.ts](src/arcade.ts)                                                                     | Input handling, the game loop, pixel lettering, effects and score display                    |
| [src/sky.ts](src/sky.ts)                                                                           | Layered scenery, parallax scrolling, rain and reflections                                    |
| [src/sprites.ts](src/sprites.ts)                                                                   | Robot expressions, collectibles and enemies drawn on a pixel grid                            |
| [src/soundtrack.ts](src/soundtrack.ts)                                                             | Web Audio instruments, percussion, music sequencing and sound effects                        |
| [src/cabinet.ts](src/cabinet.ts), [src/index.html](src/index.html), [src/style.css](src/style.css) | The arcade cabinet, controls and surrounding city                                            |
| [scripts/build.mjs](scripts/build.mjs)                                                             | Packaging the compiled scripts, styles and MIT license into a single file                    |

## Make it yours

Try changing the order of attacks in `fridgePatterns` in [src/run.ts](src/run.ts). Each sequence needs a returnable shot so the player can advance. Rebuild with `npm run build` and refresh the browser to try it.

```sh
npm test
npm run format:check
```

The [gameplay tests](tests/arcade.test.mjs) cover dash distance, spike damage, upgrades, retries and boss attacks. The [playthrough test](tests/playthrough.test.mjs) follows two routes, collects all six stars and beats the fridge without taking a hit. The [distribution tests](tests/distribution.test.mjs) check that the HTML includes the license and can run without external assets.

## License

Copyright (c) 2026 Nathan Martin. The [MIT License](LICENSE) covers the game code, generated artwork, music, documentation and screenshots in this project.
