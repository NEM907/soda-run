import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

// Evaluate the same course script the browser runs, without rendering a canvas.
const Course = runInNewContext(readFileSync('dist/run.js', 'utf8') + ';SodaCourse')
function setup() {
  const game = new Course()
  game.stage(0)
  const advance = (frames) => {
    for (let f = 0; f < frames; f++) game.step(1 / 120)
  }
  return { game, advance }
}

test('Ground and aerial dashes retain their lead without a camera snap', () => {
  // Compare the camera, actual course position and a fixed landmark through
  // two dashes, including one queued just before the cooldown expires.
  for (const airborne of [false, true]) {
    const control = new Course(),
      boosted = new Course()
    for (const run of [control, boosted]) {
      run.stage(0)
      run.items = [{ kind: 'spikes', x: 850, h: 0 }]
      if (airborne) run.jump()
    }
    boosted.boost()
    let lead = 0
    for (let f = 0; f < 230; f++) {
      if (f === 108) boosted.boost()
      control.step(1 / 120)
      boosted.step(1 / 120)
      const gain = boosted.distance - control.distance
      assert.ok(gain >= lead - 1e-8, 'never give back dash travel')
      assert.equal(boosted.x, control.x, 'no camera snap back')
      assert.ok(Math.abs(boosted.items[0].x + boosted.distance - 850) < 1e-8)
      assert.equal(boosted.height, control.height, 'dash preserves jump arc')
      if (f === 60) assert.ok(Math.abs(gain - 49) < 1e-8)
      lead = gain
    }
    assert.ok(Math.abs(lead - 98) < 1e-8)
  }
})

test('Spikes damage the robot once per contact, even during a dash', () => {
  const { game, advance } = setup()
  // Compare collisions against the actual first spike in Arch City.
  for (const input of ['walk', 'dash', 'guard', 'rush', 'jump']) {
    const run = new Course()
    run.stage(0)
    const first = run.items.find((i) => i.kind === 'spikes')
    assert.ok(first)
    while (first.x - run.x > 72) run.step(1 / 120)
    if (input === 'dash') run.boost()
    if (input === 'guard') run.guard = 0.4
    if (input === 'rush') run.rush = 1
    if (input === 'jump') run.jump()
    for (let i = 0; i < 94; i++) run.step(1 / 120)
    const hits = input === 'jump' ? 0 : 1
    assert.equal(run.stats.hp, 3 - hits, input)
    assert.equal(run.events.filter((e) => e.type === 'hit').length, hits, input)
    assert.ok(!run.events.some((e) => e.type === 'smash'), input)
  }
  game.stage(0)
  const strip = game.items.find((i) => i.kind === 'spikes' && i.halfGap)
  game.items = [strip]
  strip.x = game.x + 60
  game.boost()
  advance(100)
  assert.equal(game.stats.hp, 2, 'wide strip only hurts once through a dash')
  game.retry()
  game.items = [{ ...strip, hit: false, x: game.x - 33 }]
  game.height = 22
  game.dy = -160
  advance(1)
  assert.equal(game.stats.hp, 2, 'landing on trailing tips')
  assert.equal(game.items.length, 1, 'spikes stay on the track')
  game.retry()
  game.items = [0, 186].map((dx) => ({ kind: 'spikes', x: game.x + 40 + dx, h: 0 }))
  game.rush = 2
  advance(130)
  assert.equal(game.stats.hp, 1, 'separate rows each hurt through rush')
  game.items = [{ kind: 'spikes', x: game.x, h: 0 }]
  advance(1)
  assert.equal(game.mode, 'lost', 'spikes can take the last heart')
  game.retry()
  assert.equal(game.stats.hp, 3)
})

test('A double jump, upgrades and retries preserve the right checkpoint state', () => {
  const { game, advance } = setup()
  game.jump()
  advance(44)
  game.jump()
  advance(34)
  assert.ok(game.height > 145)
  game.jump()
  assert.equal(game.jumps, 2)
  advance(1800)
  assert.equal(game.mode, 'lost')
  game.retry()
  assert.equal(game.stats.hp, 3)
  assert.equal(game.distance, 0)
  game.stage(1)
  game.items = [0, 37, 74].map((n) => ({ kind: 'slug', x: game.x + 82 + n, h: 0 }))
  game.boost()
  advance(100)
  assert.equal(game.stats.hp, 3)
  assert.equal(game.combo, 3)
  game.distance = game.stageLength
  advance(1)
  assert.equal(game.mode, 'choose')
  game.choose(true)
  assert.ok(game.stats.slow)
  const checkpointScore = game.score
  advance(1800)
  assert.equal(game.mode, 'lost')
  game.retry()
  assert.equal(game.score, checkpointScore)
  assert.equal(game.zone, 2)
})

test('Dashing without jumping loses the boss fight', () => {
  const { game, advance } = setup()
  game.stage(2)
  // The old strategy of dashing at every bolt cannot clear the new attacks.
  for (let f = 0; f < 4800 && game.mode === 'running'; f++) {
    if (game.incoming) game.boost()
    advance(1)
  }
  assert.equal(game.mode, 'lost')
  game.retry()
  assert.equal(game.bossHP, game.bossMax)
  assert.equal(game.phase, 1)
  assert.equal(game.beam, 0)
})

test('Each fridge phase can be cleared at both game speeds with different reaction delays', () => {
  // Test immediate and delayed responses to the same cues shown on screen.
  for (const slow of [false, true])
    for (const delay of [0, 24, 36]) {
      const fight = new Course()
      fight.stats.slow = slow
      fight.stage(2)
      let jumpAt = null,
        dashAt = null
      for (let f = 0; f < 4800 && fight.mode === 'running'; f++) {
        if (fight.jumpCue) jumpAt ??= f + delay
        if (fight.incoming && fight.canReturn(fight.incoming) && !fight.cooldown)
          dashAt ??= f + delay
        if (jumpAt === f) {
          fight.jump()
          jumpAt = null
        }
        if (dashAt === f) {
          fight.boost()
          dashAt = null
        }
        fight.step(1 / 120)
      }
      const count = (type) => fight.events.filter((e) => e.type === type).length
      assert.equal(fight.mode, 'won', 'slow=' + slow + ' delay=' + delay)
      assert.equal(fight.bossHP, 0)
      assert.equal(count('hit'), 0, 'every hazard is avoidable')
      assert.equal(count('phase'), 2)
      assert.equal(count('ice'), 4)
      assert.equal(count('lock'), 3)
      assert.equal(count('beam'), 3)
      assert.equal(count('parry'), 6)
      assert.equal(fight.events.filter((e) => e.type === 'parry' && e.h > 70).length, 2)
    }
})

test('A dash does not prevent damage from ice or lasers', () => {
  const { game, advance } = setup()
  game.stage(2)
  game.bossHP = 4
  game.nextShot = 0.06
  game.boost()
  advance(45)
  assert.equal(game.stats.hp, game.stats.maxHP - 1, 'the laser hits once through a dash')
  game.retry()
  game.items = [{ kind: 'ice', x: game.x + 70, h: 0, speed: 215 }]
  game.boost()
  advance(45)
  assert.equal(game.stats.hp, game.stats.maxHP - 1, 'the ice hits through a dash')
})
