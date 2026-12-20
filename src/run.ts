// Logical pixels and seconds. The course runs in fixed steps independently of rendering.
type SodaKind = 'slug' | 'drone' | 'spikes' | 'can' | 'heart' | 'star' | 'bolt' | 'return' | 'ice'
type SodaItem = {
  kind: SodaKind
  x: number
  h: number
  dead?: boolean
  hit?: boolean
  halfGap?: number
  speed?: number
}
type SodaEvent = { type: string; x: number; h: number; points: number }
type SodaMode = 'ready' | 'running' | 'paused' | 'choose' | 'lost' | 'won'
type SodaStats = {
  hp: number
  maxHP: number
  cans: number
  stars: number
  points: number
  peak: number
  magnet: boolean
  slow: boolean
}
// Each row ends with a counterattack opportunity. A missed shot repeats
// that opportunity. Only a successful return advances the fight.
type FridgeMove = 'shot' | 'ice' | 'beam' | 'pair'
const fridgePatterns: FridgeMove[][] = [
  ['shot'],
  ['ice', 'shot'],
  ['beam', 'shot'],
  ['pair'],
  ['ice', 'beam', 'shot'],
  ['beam', 'pair'],
]
class SodaCourse {
  mode: SodaMode = 'ready'
  zone = 0
  distance = 0
  clock = 0
  speed = 0
  stageLength = 0
  items: SodaItem[] = []
  events: SodaEvent[] = []
  stats: SodaStats = {
    hp: 3,
    maxHP: 3,
    cans: 0,
    stars: 0,
    points: 0,
    peak: 0,
    magnet: false,
    slow: false,
  }
  checkpoint = { ...this.stats }
  height = 0
  dy = 0
  jumps = 0
  guard = 0
  dash = 0
  cooldown = 0
  hurt = 0
  jumpBuffer = 0
  dashBuffer = 0
  combo = 0
  comboTime = 0
  fizz = 0
  rush = 0
  nextShot = 0
  readonly bossMax = fridgePatterns.length
  bossHP = this.bossMax
  bossFlash = 0
  private sequence = 0
  bossHeight = 18
  beam = 0
  phaseTime = 0
  private readonly dashTime = 0.34
  readonly x = 76
  get phase() {
    return this.bossHP > 4 ? 1 : this.bossHP > 2 ? 2 : 3
  }
  get move() {
    return fridgePatterns[this.bossMax - this.bossHP]?.[this.sequence]
  }
  get warning() {
    return this.move === 'beam' ? (this.stats.slow ? 1.28 : 1.05) : 0.55
  }
  get charging() {
    return this.bossHP > 0 && this.nextShot <= this.warning && this.beam <= 0
  }
  get bossX() {
    return (
      405 +
      Math.sin(this.clock * (1.8 + this.phase * 0.4)) * (7 + this.phase * 4) +
      this.bossFlash * 28
    )
  }
  get mult() {
    return this.rush > 0 ? 5 : Math.min(4, 1 + Math.floor(this.combo / 4))
  }
  get score() {
    return Math.round(this.stats.points)
  }
  get progress() {
    return this.zone === 2
      ? 1 - this.bossHP / this.bossMax
      : Math.min(1, this.distance / this.stageLength)
  }
  get incoming() {
    return this.items.find((i) => i.kind === 'bolt' && i.x > this.x - 22 && i.x < this.x + 135)
  }
  get jumpCue() {
    if (this.zone !== 2 || this.height > 0) return false
    if (this.move === 'beam' && this.nextShot <= 0.48) return true
    return this.items.some(
      (i) => i.kind === 'ice' && i.x > this.x && i.x - this.x <= 0.55 * (i.speed ?? this.speed),
    )
  }
  canReturn(shot: SodaItem) {
    return Math.abs(this.height + 21 - (shot.h + 9)) < 36
  }
  emit(type: string, x = this.x, h = this.height + 30, points = 0) {
    this.events.push({ type, x, h, points })
  }
  stage(zone: number) {
    this.zone = zone
    this.mode = 'running'
    this.events = []
    this.distance =
      this.clock =
      this.height =
      this.dy =
      this.jumps =
      this.jumpBuffer =
      this.dashBuffer =
        0
    this.fizz =
      this.rush =
      this.combo =
      this.comboTime =
      this.guard =
      this.dash =
      this.cooldown =
      this.hurt =
        0
    this.nextShot = 1.95
    this.sequence = this.bossFlash = this.beam = 0
    this.bossHeight = 18
    this.phaseTime = zone === 2 ? 1.35 : 0
    this.bossHP = this.bossMax
    this.items = []
    this.speed = zone === 0 ? 188 : zone === 1 ? 220 : 160
    if (zone !== 2) this.course()
    this.checkpoint = { ...this.stats }
    this.emit('start')
  }
  choose(right: boolean) {
    if (this.mode !== 'choose') return
    if (this.zone === 0) {
      if (right) this.stats.maxHP++
      else this.stats.magnet = true
    } else {
      if (right) this.stats.slow = true
      else this.stats.maxHP++
    }
    this.stats.hp = this.stats.maxHP
    this.stage(this.zone + 1)
  }
  retry() {
    this.stats = { ...this.checkpoint }
    this.stage(this.zone)
  }
  // Each pattern is a small route. The gold star paths reward a late second jump.
  private course() {
    const hard = this.zone === 1
    const add = (kind: SodaKind, x: number, h = 0) => this.items.push({ kind, x, h })
    const row = (x: number, n: number, h = 10, gap = 41) => {
      for (let a = 0; a < n; a++) add('can', x + a * gap, h)
    }
    const arc = (x: number, high = false) => {
      for (let a = -2; a <= 2; a++)
        add('can', x + a * 36, high ? 122 - a * a * 11 : 83 - a * a * 13)
    }
    const pick = (a: string, b: string) => (Math.random() < 0.5 ? a : b)
    const patterns = hard
      ? [
          'stairs',
          'pack',
          'star',
          pick('bridge', 'spikes'),
          'swarm',
          'ladder',
          'heal',
          'twin',
          'star',
          'swarm',
          pick('bridge', 'stairs'),
          'twin',
          'stairs',
          'star',
          'pack',
        ]
      : [
          'hop',
          'pack',
          'star',
          pick('hop', 'stairs'),
          'bridge',
          'heal',
          'star',
          pick('swarm', 'stairs'),
          'spikes',
          'pack',
          'star',
          'twin',
        ]
    const width = hard ? 335 : 325
    let x = hard ? 420 : 514
    row(177, hard ? 4 : 6)
    for (const pattern of patterns) {
      switch (pattern) {
        case 'hop':
          arc(x)
          add('spikes', x)
          break
        case 'spikes':
          arc(x)
          this.items.push({ kind: 'spikes', x, h: 0, halfGap: 17 })
          break
        case 'stairs':
          add('slug', x - 42)
          add('drone', x + 66, 41)
          row(x - 64, 2, 55)
          row(x + 30, 3, 100)
          break
        case 'pack':
          row(x - 144, 3)
          for (let n = 0; n < 3; n++) add('slug', x - 16 + n * 37)
          row(x - 5, 3, 66)
          break
        case 'star':
          add('drone', x, 76)
          for (let a = -3; a <= 3; a++)
            if (a !== 0) add('can', x + a * 37, 145 - Math.round(a * a * 12))
          add('star', x, 144)
          row(x - 48, 3)
          break
        case 'heal':
          row(x - 123, 3)
          add('heart', x, 49)
          row(x + 62, 3)
          break
        case 'ladder':
          arc(x, true)
          add('drone', x, 65)
          add('slug', x - 65)
          add('slug', x + 60)
          break
        case 'twin':
          add('spikes', x - 94)
          add('spikes', x + 92)
          row(x - 98, 3, 62)
          row(x + 24, 3, 63)
          add('can', x, 103)
          break
        case 'bridge':
          row(x - 114, 6, 9, 45)
          add('drone', x - 52, 66)
          add('drone', x + 48, 66)
          break
        case 'swarm':
          add('drone', x - 48, 31)
          add('drone', x + 21, 29)
          add('drone', x + 88, 30)
          arc(x, true)
          break
      }
      x += width
    }
    row(x - 158, 4)
    this.stageLength = x + 95
    this.items.sort((a, b) => a.x - b.x)
  }
  jump() {
    if (this.mode !== 'running') return
    if (this.jumps >= 2) {
      if (this.dy < 0 && this.height < 60) this.jumpBuffer = 0.12
      return
    }
    this.jumpBuffer = 0
    this.dy = this.jumps === 0 ? 430 : 410
    this.jumps++
    this.emit(this.jumps === 1 ? 'jump' : 'double', this.x, this.height)
  }
  boost() {
    if (this.mode !== 'running') return
    if (this.cooldown > 0) {
      if (this.cooldown < 0.14) this.dashBuffer = 0.15
      return
    }
    this.dashBuffer = 0
    this.guard = 0.42
    this.dash = this.dashTime
    this.cooldown = 0.96
    this.emit('dash')
  }
  private collect(i: SodaItem) {
    i.dead = true
    const kind = i.kind
    if (kind === 'heart') this.stats.hp = Math.min(this.stats.maxHP, this.stats.hp + 1)
    if (kind === 'can') this.stats.cans++
    if (kind === 'star') this.stats.stars++
    this.combo++
    this.comboTime = 1.65
    this.stats.peak = Math.max(this.combo, this.stats.peak)
    const points =
      (kind === 'star' ? 250 : kind === 'heart' ? 50 : kind === 'can' ? 10 : 40) * this.mult
    this.stats.points += points
    this.emit(kind === 'slug' || kind === 'drone' ? 'smash' : kind, i.x, i.h + 16, points)
    if (this.zone === 2 || this.rush > 0) return
    this.fizz += kind === 'star' ? 4 : kind === 'can' ? 1 : 2
    if (this.fizz >= 16) {
      this.fizz = 0
      this.rush = 3.15
      this.emit('rush')
    }
  }
  private damage(i?: SodaItem) {
    // Terrain stays on screen. A continuous strip can hit once, even during
    // a dash, sugar rush, or the recovery period from another obstacle.
    if (i?.kind === 'spikes') {
      if (i.hit) return
      i.hit = true
    } else {
      if (i) i.dead = true
      if (this.hurt > 0) return
    }
    this.hurt = 1.65
    this.combo = this.comboTime = 0
    this.stats.hp--
    this.emit('hit')
    if (this.stats.hp === 0) {
      this.mode = 'lost'
      this.emit('over')
    }
  }
  private boss(dt: number) {
    this.bossFlash = Math.max(0, this.bossFlash - dt)
    this.phaseTime = Math.max(0, this.phaseTime - dt)
    this.beam = Math.max(0, this.beam - dt)
    const aim = this.move === 'pair' ? 50 : this.move === 'shot' ? 10 : 2
    const target = this.beam > 0 ? 2 : this.charging ? aim : 18 + 9 * Math.cos(this.clock * 3.5)
    this.bossHeight += (target - this.bossHeight) * Math.min(1, dt * 9)
    if (this.items.some((i) => i.kind === 'return')) return
    const charging = this.charging
    this.nextShot -= dt
    if (!charging && this.charging && this.move === 'beam') this.emit('lock')
    if (this.nextShot > 0) return
    const move = this.move
    const x = this.bossX - 38
    const speed = (180 + this.phase * 22) * (this.stats.slow ? 0.81 : 1)
    const travel = (x - this.x) / speed
    if (move === 'beam') {
      this.beam = 0.18
      this.emit('beam', x, 22)
      this.sequence++
      this.nextShot = 1.04
      return
    }
    if (move === 'ice' || move === 'pair') {
      const iceX = move === 'pair' ? x - 44 : x
      this.items.push({ kind: 'ice', x: iceX, h: 0, speed })
      this.emit('ice', iceX, 22)
      if (move === 'ice') {
        for (const n of [-1, 0, 1]) {
          this.items.push({
            kind: n === 0 && this.phase === 3 ? 'heart' : 'can',
            x: x + 39 * n,
            h: n === 0 ? 82 : 62,
            speed,
          })
        }
        this.sequence++
        this.nextShot = travel + 0.34 + this.warning
        return
      }
    }
    // In a pair, the bolt trails the ice and meets the bot at jump height.
    const shotX = x + (move === 'pair' ? 26 : 0),
      h = move === 'pair' ? 88 : 13
    this.items.push({ kind: 'bolt', x: shotX, h, speed })
    this.emit('shot', shotX, h + 9)
    this.nextShot = travel + 1.05
  }
  private fridgeHit() {
    this.bossHP--
    this.bossFlash = 0.42
    this.stats.points += 400
    this.emit('bossHit', this.bossX, this.bossHeight + 55, 400)
    if (!this.bossHP) {
      this.mode = 'won'
      this.stats.points += 1000 + this.stats.hp * 250
      this.emit('win')
      return
    }
    this.sequence = 0
    const newPhase = this.bossHP % 2 === 0
    this.phaseTime = newPhase ? 1.1 : 0
    if (newPhase) this.emit('phase')
    this.nextShot = this.warning + (newPhase ? 1.3 : 0.56)
  }
  step(dt: number) {
    if (this.mode !== 'running') return
    this.clock += dt
    this.guard = Math.max(0, this.guard - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.hurt = Math.max(0, this.hurt - dt)
    this.rush = Math.max(0, this.rush - dt)
    this.comboTime = Math.max(0, this.comboTime - dt)
    if (!this.comboTime) this.combo = 0
    this.jumpBuffer -= dt
    this.dashBuffer -= dt
    if (this.dashBuffer > 0 && this.cooldown <= 0) this.boost()
    // Keep the bot anchored to the camera. Ease out a full 49 px of real
    // course travel, including the last partial step, without any recoil.
    const before = this.dash
    this.dash = Math.max(0, before - dt)
    const boost = 49 * ((before / this.dashTime) ** 3 - (this.dash / this.dashTime) ** 3)
    const v =
      this.speed + (this.zone === 2 ? 0 : Math.min(29, this.clock * 1.5)) + (this.rush > 0 ? 49 : 0)
    const travel = dt * v + boost
    this.distance += travel
    if (this.zone !== 2) this.stats.points += travel * 0.06
    else this.boss(dt)
    const previous = this.height
    this.height += this.dy * dt - 550 * dt * dt
    this.dy -= 1100 * dt
    if (this.height <= 0) {
      if (previous > 0) this.emit('land', this.x, 1)
      this.height = this.dy = this.jumps = 0
      if (this.jumpBuffer > 0) this.jump()
    }
    if (this.beam > 0 && this.height < 30 && this.hurt <= 0) {
      this.damage()
      if (this.mode !== 'running') return
    }
    for (const item of this.items) {
      const kind = item.kind
      if (kind === 'return') {
        item.x += dt * 470
        item.h += (this.bossHeight + 43 - item.h) * dt * 5
        if (item.x > this.bossX - 33) {
          item.dead = true
          this.fridgeHit()
          if (this.mode !== 'running') return
        }
        continue
      }
      item.x -= dt * (item.speed ?? v) + boost
      if (item.x > 520 || item.x < -40) continue
      const dx = item.x - this.x,
        dh = item.h + 11 - (this.height + 21)
      if (kind === 'can' || kind === 'heart' || kind === 'star') {
        if (
          kind === 'can' &&
          dx > -70 &&
          Math.hypot(dx, dh) < (this.rush > 0 ? 174 : this.stats.magnet ? 97 : 42)
        ) {
          item.x -= dx * dt * 10
          item.h -= dh * dt * 12
        }
        if (Math.abs(dx) < 26 && Math.abs(dh) < (kind === 'star' ? 33 : 30)) this.collect(item)
        continue
      }
      if (kind === 'spikes') {
        // Outside tips are 12 px from each tile's center. The wheels reach
        // 16 px either side of the player. Two adjacent tiles form one strip.
        const reach = 12 + 16 + (item.halfGap ?? 0)
        if (Math.abs(dx) < reach && this.height < item.h + 21) this.damage(item)
        if (this.mode !== 'running') return
        continue
      }
      if (kind === 'ice') {
        // Only the central ice crystals extend above the block.
        if (Math.abs(dx) < 31 && this.height < (Math.abs(dx) < 20 ? 32 : 18)) this.damage(item)
        if (this.mode !== 'running') return
        continue
      }
      if (kind === 'bolt' && this.dash > 0 && this.canReturn(item) && dx >= -26 && dx <= 73) {
        item.kind = 'return'
        this.emit('parry', item.x, item.h + 12)
        continue
      }
      const top = item.h + (kind === 'bolt' ? 17 : kind === 'slug' ? 27 : 24)
      if (this.height >= top || this.height + 37 <= item.h + 2) continue
      if (kind !== 'bolt' && (this.rush > 0 || this.guard > 0) && dx <= 48 && dx >= -39) {
        this.collect(item)
        // A well-timed dash clears the rest of the pack.
        if (this.guard > 0) this.guard = Math.max(0.58, this.guard)
      } else if (Math.abs(dx) < (kind === 'bolt' ? 22 : 28)) {
        if ((kind === 'slug' || kind === 'drone') && this.dy < 0 && previous >= top - 11) {
          this.collect(item)
          this.dy = 312
          this.jumps = 1
        } else this.damage(item)
      }
      if (this.mode !== 'running') return
    }
    this.items = this.items.filter((i) => !i.dead && i.x > -40)
    if (this.zone < 2 && this.distance >= this.stageLength) {
      this.stats.hp = this.stats.maxHP
      this.mode = 'choose'
      this.stats.points += 350
      this.emit('stage')
    }
  }
}
