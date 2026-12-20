import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

// Use only the controls and cues available to a player.
function play(game) {
  if (game.zone === 2) {
    if (game.jumpCue) game.jump()
    const shot = game.incoming
    if (shot && game.canReturn(shot) && !game.cooldown) game.boost()
    return
  }

  const ahead = (kind, pixels, below = Infinity) =>
    game.items.some((i) => i.kind === kind && i.h < below && i.x > game.x && i.x - game.x < pixels)
  if (!game.jumps && (ahead('star', 165) || ahead('spikes', 80))) game.jump()
  // Jump again near the apex to reach stars or clear a second spike strip.
  if (game.jumps === 1 && game.height >= 75 && (ahead('star', 180) || ahead('spikes', 180)))
    game.jump()
  if (!game.cooldown && (ahead('slug', 85) || ahead('drone', 85, 35))) game.boost()
}

test('A player can collect all six stars and beat the fridge without taking damage', () => {
  const source = readFileSync('dist/run.js', 'utf8')
  // Exercise both alternatives at each fork without changing the host's random generator.
  for (const roll of [0.25, 0.75]) {
    const math = Object.create(Math)
    math.random = () => roll
    const Course = runInNewContext(source + ';SodaCourse', { Math: math })
    const game = new Course()
    game.stage(0)
    for (let zone = 0; zone < 3; zone++) {
      assert.equal(game.zone, zone)
      for (let frame = 0; frame < 40 * 120 && game.mode === 'running'; frame++) {
        if (frame % 6 === 0) play(game) // Check for the next move every 50 ms.
        game.step(1 / 120)
      }
      assert.equal(game.mode, zone < 2 ? 'choose' : 'won')
      assert.ok(!game.events.some((e) => e.type === 'hit'), 'damage in stage ' + (zone + 1))
      if (zone < 2) game.choose(zone === 1) // Can magnet, then slow shots.
    }
    assert.equal(game.stats.stars, 6)
    assert.equal(game.bossHP, 0)
  }
})
