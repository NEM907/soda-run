;(() => {
  const game = document.querySelector<HTMLElement>('#arcade')!
  const button = (id: string) => game.querySelector<HTMLButtonElement>('#' + id)!
  const screen = game.querySelector<HTMLCanvasElement>('#screen')!
  const ctx = screen.getContext('2d', { alpha: false })!
  const sound = new SodaSound()
  const instructions = game.querySelector<HTMLElement>('#instructions')!
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const still = () => reduced.matches
  const $play = button('play'),
    $pause = button('hold'),
    $sound = button('sound'),
    $again = button('again')
  const $a = button('optionA'),
    $b = button('optionB'),
    $jump = button('jump'),
    $dash = button('boost')
  const dark = '#211631',
    ivory = '#fff9e6',
    gold = '#ffcf46',
    mint = '#74ffde',
    pink = '#ff7ea6',
    violet = '#946dff',
    ice = '#83eaff'
  const steps = ['ARCH CITY', 'NEON ALLEY', 'FRIDGE FIGHT']
  const phases = ['COLD START', 'DEEP FREEZE', 'OVERDRIVE']
  let run = new SodaCourse()
  let anim = 0,
    last = 0,
    now = 0,
    buffer = 0,
    freeze = 0,
    shake = 0,
    modeTime = 0
  let winStart = 0
  const finale = 1.05
  const winTime = () => (still() ? finale : Math.min(finale, now - winStart))
  let best = 0,
    newBest = false,
    guide = '',
    previousRush = false
  const highScore = game.querySelector<HTMLElement>('#best')!
  const format = (n: number) => String(Math.round(n)).padStart(5, '0')
  const storageKey = 'soda-run.best.v1'
  try {
    const saved = Number(localStorage.getItem(storageKey))
    if (Number.isSafeInteger(saved) && saved > 0 && saved < 1000000) best = saved
  } catch {
    // Some browsers disable storage for local files. A session best still works.
  }
  highScore.textContent = format(best)
  const $expand = button('expand')
  $expand.hidden = !document.fullscreenEnabled
  async function toggleFullScreen() {
    if (!document.fullscreenEnabled) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      if (run.mode === 'running') screen.focus({ preventScroll: true })
    } catch {
      // A sandboxed embed may deny full screen even when the API is present.
      $expand.hidden = true
    }
  }
  $expand.onclick = toggleFullScreen
  document.addEventListener('fullscreenchange', () => {
    const full = Boolean(document.fullscreenElement)
    $expand.setAttribute('aria-pressed', String(full))
    $expand.title = full ? 'Exit full screen (F)' : 'Full screen (F)'
  })
  const floor = 222
  const pixels = Array<{
    x: number
    y: number
    dx: number
    dy: number
    ttl: number
    c: string
    size: number
  }>()
  const tags = Array<{ x: number; y: number; life: number; msg: string; color: string }>()
  ctx.scale(2, 2)
  ctx.imageSmoothingEnabled = false

  function rect(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function plate(x: number, y: number, w: number, h: number, color = dark) {
    rect(x + 3, y, w - 6, h, color)
    rect(x, y + 3, w, h - 6, color)
  }
  function sprite(kind: string, x: number, y: number, pose = 'idle', scale = 1, phase = 1) {
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    ctx.scale(scale, scale)
    drawSodaSprite(ctx, kind, 0, 0, now, pose, phase)
    ctx.restore()
  }
  // A compact pixel typeface, drawn at integer multiples of the scene grid.
  const letters: Record<string, string> = {
    A: '0e11111f111111',
    B: '1e11111e11111e',
    C: '0f10101010100f',
    D: '1e11111111111e',
    E: '1f10101e10101f',
    F: '1f10101e101010',
    G: '0f10101311110f',
    H: '1111111f111111',
    I: '0e04040404040e',
    J: '0702020212120c',
    K: '11121418141211',
    L: '1010101010101f',
    M: '111b1515111111',
    N: '11191513111111',
    O: '0e11111111110e',
    P: '1e11111e101010',
    Q: '0e11111115120d',
    R: '1e11111e141211',
    S: '0f10100e01011e',
    T: '1f040404040404',
    U: '1111111111110e',
    V: '111111110a0a04',
    W: '1111111515150a',
    X: '11110a040a1111',
    Y: '11110a04040404',
    Z: '1f01020408101f',
    '0': '0e11131519110e',
    '1': '040c040404040e',
    '2': '1e01010e10101f',
    '3': '1e01010e01011e',
    '4': '02060a121f0202',
    '5': '1f10101e01011e',
    '6': '0e10101e11110e',
    '7': '1f010204080808',
    '8': '0e11110e11110e',
    '9': '0e11110f01010e',
    '+': '0004041f040400',
    '!': '04040404040004',
    '/': '01010204081010',
    '-': '0000000e000000',
    '.': '00000000000606',
    '?': '0e110102040004',
  }
  const glyphs = new Map<string, number[][]>()
  for (const [letter, data] of Object.entries(letters)) {
    const rows: number[][] = []
    for (let j = 0; j < 7; j++) {
      const bits = parseInt(data.slice(2 * j, 2 * j + 2), 16)
      for (let i = 0; i < 5; i++) if (bits & (16 >> i)) rows.push([i, j])
    }
    glyphs.set(letter, rows)
  }
  function text(msg: string, x: number, y: number, color = ivory, size = 1, edge = 0) {
    x = Math.round(x - ((msg.length * 6 - 1) * size) / 2)
    for (const ch of msg) {
      for (const [i, j] of glyphs.get(ch) || [])
        rect(x + i * size - edge, y + j * size - edge, size + edge * 2, size + edge * 2, color)
      x += size * 6
    }
  }
  function pop(msg: string, x: number, y: number, color: string, s = 2) {
    text(msg, x, y + 1, dark, s, 1)
    text(msg, x, y, dark, s, 1)
    text(msg, x, y, color, s)
  }
  function meter(x: number, y: number, width: number, amt: number, color: string) {
    rect(x, y, width, 5, '#4b3a60')
    rect(x, y, amt * width, 5, color)
    rect(x, y, amt * width, 1, '#ffffff60')
  }
  function card(top: string, big: string, sub: string, color = gold) {
    rect(0, 0, 480, 270, '#1f16385e')
    plate(68, 67, 344, 139, dark)
    plate(68, 62, 344, 139, ivory)
    plate(71, 65, 338, 133, dark)
    text(top, 240, 83, mint, 2)
    text(big, 240, 113, color, big.length > 13 ? 3 : 4)
    text(sub, 240, 164, ivory, sub.length > 26 ? 1 : 2)
  }
  function splash() {
    drawSodaSky(ctx, 0, now * 12, now, 0)
    const bounce = still() ? 0 : Math.round(2 * Math.sin(now * 3))
    ctx.save()
    ctx.transform(1, 0, -0.12, 1, 9, bounce)
    for (const [msg, x, col] of [
      ['SODA', 152, ivory],
      ['RUN', 344, gold],
    ] as const) {
      text(msg, x, 57, dark, 8, 4)
      text(msg, x, 51, dark, 8, 4)
      text(msg, x, 52, '#c07756', 8, 1)
      text(msg, x, 49, col, 8, 1)
    }
    ctx.restore()
    plate(150, 122, 180, 21)
    text('FRIDGE REVENGE', 240, 125, ivory, 2)
    sprite('bot', 74, 222, 'idle', 1.6)
    for (let i = 0; i < 4; i++)
      sprite(
        'can',
        149 + i * 36,
        211 - 25 * Math.sin((i * Math.PI) / 3) + Math.sin(now * 5 + i) * 3,
      )
    sprite('slug', 306, 222)
    sprite('fridge', 411, 217 + Math.sin(now * 3) * 4, 'idle', 0.91)
    rect(0, 243, 480, 27, dark)
    text('3 STAGES', 88, 249, ivory, 2)
    text('6 STARS', 240, 249, gold, 2)
    text('1 ANGRY FRIDGE', 388, 249, mint, 2)
  }
  function hud() {
    const s = run.stats
    plate(8, 8, 114, 30)
    plate(358, 8, 114, 30)
    for (let i = 0; i < s.maxHP; i++) {
      ctx.globalAlpha = i < s.hp ? 1 : 0.23
      sprite('heart', 24 + i * 26, 32, 'idle', 0.83)
    }
    ctx.globalAlpha = 1
    text(format(run.score), 417, 16, gold, 2)
    plate(132, 8, 216, 30)
    text(steps[run.zone], 240, 12, ivory, 2)
    if (run.zone === 2) {
      for (let i = 0; i < run.bossMax; i++)
        rect(143 + i * 33, 29, 29, 5, run.bossHP > i ? [pink, gold, ice][i >> 1] : '#594969')
    } else meter(143, 29, 194, run.progress, mint)
    rect(0, 240, 480, 30, dark)
    text('DASH', 40, 248, ivory, 2)
    meter(75, 252, 69, 1 - run.cooldown / 0.96, run.cooldown > 0 ? violet : mint)
    if (run.zone < 2) {
      text(run.rush > 0 ? 'RUSH' : 'FIZZ', 190, 248, run.rush > 0 ? gold : ivory, 2)
      meter(222, 252, 72, run.rush > 0 ? run.rush / 3.15 : run.fizz / 16, gold)
    } else text('PHASE ' + run.phase + '/3', 228, 248, [ice, gold, pink][run.phase - 1], 2)
    sprite('can', 323, 264, 'idle', 0.78)
    text(String(s.cans), 353, 248, gold, 2)
    sprite('star', 408, 265, 'idle', 0.82)
    text(s.stars + '/6', 448, 248, ivory, 2)
    if (run.combo >= 2) pop(run.combo + ' X' + run.mult, 417, 48, mint, 2)
  }
  function knockout() {
    const t = winTime()
    const fall = run.bossHeight + 10
    const bounce = Math.max(0, fall + 80 * t - 510 * t * t)
    const x = run.bossX - 8
    sprite(
      'fridge',
      x + Math.round(bounce * 0.12 * Math.sin(t * 46)),
      floor + 10 - bounce,
      'dead',
      1,
      3,
    )
    if (t >= finale) return
    // The fridge spills its cargo on the last hit.
    for (let i = 0; i < 8; i++) {
      const age = t - i * 0.033
      if (age < 0) continue
      const y = floor - run.bossHeight - 42 - (195 + (i % 3) * 56) * age + 485 * age * age
      if (y > floor + 22) continue
      ctx.save()
      ctx.translate(Math.round(x + (48 - i * 59) * age), Math.round(y))
      ctx.rotate((Math.round(age * (i % 2 ? 12 : -12)) * Math.PI) / 8)
      sprite('can', 0, 12)
      ctx.restore()
    }
    pop('K.O.!', 225, 94, gold, 5)
  }
  function fridge() {
    if (run.mode === 'won') return knockout()
    const g = run,
      x = g.bossX - 8,
      y = floor - g.bossHeight - 42
    const laser = g.beam > 0 || (g.charging && g.move === 'beam')
    const frost = g.move === 'ice' || g.move === 'pair'
    const pose =
      g.bossFlash > 0 ? 'hit' : laser ? 'beam' : g.charging ? (frost ? 'freeze' : 'charge') : 'idle'
    sprite('fridge', g.bossX, floor - g.bossHeight, pose, 1, g.phase)
    if (laser) {
      // The dotted aiming line follows the same path as the live beam.
      const line = floor - 22,
        firing = g.beam > 0
      const trail = (u: number) => line - Math.max(0, 1 - (x - u) / 56) * (line - y)
      if (firing) {
        for (let u = 0; u < x; u += 4) {
          const v = trail(u)
          rect(u, v - 13, 4, 26, '#ff723d4a')
          rect(u, v - 8, 4, 16, '#db2853')
          rect(u, v - 5, 4, 10, gold)
          rect(u, v - 2, 4, 4, ivory)
        }
        for (let i = 0; i < 24; i++)
          rect((i * 67 + now * 205) % 310, line + Math.sin(now * 27 + i * 43) * 14, 5, 2, gold)
      } else {
        for (let u = 0; u < x; u += 8) {
          rect(u, trail(u) - 2, 6, 5, dark)
          rect(u, trail(u) - 1, 6, 3, g.nextShot < 0.48 ? gold : pink)
        }
        rect(0, 222, 333, 5, dark)
        rect(0, 223, 333 * (1 - g.nextShot / g.warning), 3, gold)
      }
    }
    if (g.charging) {
      const size = 8 + (g.nextShot / g.warning) * 37
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9 + now * 5
        rect(
          x - 2 + Math.cos(a) * size,
          y - 2 + Math.sin(a) * size,
          4,
          4,
          laser ? gold : frost ? ice : pink,
        )
      }
    }
  }
  function bossPrompt() {
    const g = run,
      shot = g.incoming
    function banner(msg: string, color: string) {
      const w = 12 * msg.length + 20
      plate(240 - w / 2, 51, w, 27)
      text(msg, 240, 58, color, 2)
    }
    if (g.mode !== 'running') return
    if (g.phaseTime > 0)
      return banner('P' + g.phase + ' / ' + phases[g.phase - 1], [ice, gold, pink][g.phase - 1])
    if (g.jumpCue) return banner('JUMP!', gold)
    if (shot) {
      if (g.dash > 0) return
      if (!g.canReturn(shot)) {
        if (g.height + 21 > shot.h + 9) return banner('LAND!', gold)
        if (g.dy <= 0) return banner('JUMP!', gold)
        return
      }
      if (g.cooldown > 0) return banner('RECHARGING', violet)
      rect(33, 223, 135, 3, mint)
      return banner(shot.h > 50 ? 'AIR DASH!' : 'DASH!', mint)
    }
    if (g.charging && g.move === 'beam') return banner('LOW LASER', gold)
    const block = g.items.some((i) => i.kind === 'ice' && i.x > g.x)
    if (block || (g.charging && (g.move === 'ice' || g.move === 'pair')))
      return banner(g.move === 'pair' ? 'ICE + AIR SHOT' : 'ICE BLOCK', ice)
    if (g.charging || g.items.some((i) => i.kind === 'bolt' && i.x > g.x))
      return banner('RED SHOT', pink)
  }
  function drawWorld() {
    const g = run,
      boss = g.zone === 2
    drawSodaSky(ctx, g.zone, g.distance, now, Math.min(1, g.rush * 2))
    if (boss) fridge()
    for (const item of g.items) {
      if (item.x > 514 || item.dead) continue
      const x = item.x,
        y = floor - item.h
      if (item.kind === 'spikes' && item.halfGap) {
        sprite('spikes', x - item.halfGap, y)
        sprite('spikes', x + item.halfGap, y)
      } else if (item.kind === 'return') {
        ctx.save()
        ctx.translate(Math.round(x), Math.round(y))
        ctx.scale(-1, 1)
        for (let i = 0; i < 4; i++) rect(6 + i * 5, -10, 6, 4, i % 2 ? ivory : mint)
        sprite('bolt', 0, 0)
        ctx.restore()
      } else {
        if (item.kind === 'bolt') {
          for (let i = 0; i < 4; i++)
            rect(x + 10 + i * 7, y - 10 + (i % 2 ? 2 : -2), 8 - i, 4 - (i % 2), i < 2 ? pink : gold)
        }
        sprite(item.kind, x, y + (item.kind === 'can' ? 2 * Math.sin(now * 6 + x * 0.07) : 0))
      }
    }
    const t = g.mode === 'won' ? winTime() : 0
    const y = floor - Math.max(0, g.height + g.dy * t - 550 * t * t)
    rect(g.x - 17, 220, 34, 3, '#291a4277')
    const pose =
      g.mode === 'won' || g.mode === 'choose'
        ? 'win'
        : g.mode === 'lost' || g.hurt > 1.33
          ? 'hurt'
          : g.dash > 0
            ? 'dash'
            : g.rush > 0
              ? 'rush'
              : g.height > 0
                ? g.jumps === 2
                  ? 'double'
                  : 'jump'
                : 'roll'
    if (g.dash > 0 || g.rush > 0 || g.guard > 0) {
      for (let i = 0; i < 6; i++)
        rect(
          g.x - 17 - ((i * 11 + now * 130) % 58),
          y - 5 - i * 6,
          20 + ((i * 3) % 9),
          3,
          (g.rush > 0 ? [gold, ivory, pink] : [mint, ivory, violet])[i % 3],
        )
      if (g.guard > 0 && pose !== 'hurt')
        for (let i = -4; i < 5; i++)
          rect(g.x + 33 - i * i, y - 23 + 6 * i, 4, 6, i % 2 ? mint : ivory)
    }
    if (g.hurt > 0 && Math.floor(g.hurt * 9) % 2 === 0 && !still()) ctx.globalAlpha = 0.62
    sprite('bot', g.x, y, pose)
    ctx.globalAlpha = 1
    if (boss) bossPrompt()
    else if (g.clock < 1.55 && g.mode === 'running' && (g.zone !== 0 || g.distance < 280)) {
      const msg = g.zone === 1 ? 'GRAB THE STARS!' : 'COLLECT THE CANS!'
      plate(240 - msg.length * 6 - 10, 62, msg.length * 12 + 20, 26)
      text(msg, 240, 68, gold, 2)
    } else if (g.rush > 2.25) pop('SUGAR RUSH!', 240, 66, gold, 3)
    else if (g.zone === 0 && g.distance > 160 && g.distance < 425) pop('JUMP!', 275, 98, ivory)
    else if (g.zone === 0 && g.distance > 500 && g.distance < 752) pop('DASH!', 271, 105, mint)
    else if (g.zone === 0 && g.distance > 808 && g.distance < 1052)
      pop('JUMP TWICE!', 250, 47, gold)
    if (g.hurt > 1.51 && !still()) rect(0, 0, 480, 270, '#ff326221')
  }
  function draw() {
    if (run.mode === 'ready') {
      splash()
      return
    }
    ctx.save()
    if (shake > 0 && !still())
      ctx.translate(Math.round(Math.sin(now * 90) * shake), Math.round(Math.cos(now * 110) * shake))
    drawWorld()
    ctx.restore()
    for (const p of pixels) rect(p.x, p.y, p.size, p.size, p.c)
    for (const t of tags) pop(t.msg, t.x, t.y, t.color, t.msg.length > 6 ? 1 : 2)
    hud()
    if (run.hurt > 1) {
      plate(25, 42, 80, 22)
      text('-1 HP', 65, 46, pink, 2)
    }
    const s = run.stats
    if (run.mode === 'choose')
      card(
        'STAGE ' + (run.zone + 1) + ' CLEAR',
        'POWER UP!',
        run.zone ? 'NEXT / FRIDGE FIGHT' : 'NEXT / NEON ALLEY',
      )
    if (run.mode === 'paused') card(steps[run.zone], 'PAUSED', 'BEST ' + format(best))
    if (run.mode === 'lost')
      card(
        newBest ? 'NEW BEST!' : 'STAGE ' + (run.zone + 1) + ' / 3',
        'BOT DOWN',
        'SCORE ' + format(run.score),
        pink,
      )
    if (run.mode === 'won' && winTime() >= finale)
      card(
        newBest ? 'NEW BEST!' : 'FRIDGE DEFEATED',
        s.stars === 6 ? 'PERFECT RUN!' : 'DELIVERED!',
        s.stars + '/6 STARS   ' + format(run.score),
      )
  }

  function burst(x: number, y: number, qty: number, colors: string[]) {
    if (still()) return
    for (let i = 0; i < qty; i++) {
      const r = Math.random() * 125,
        ang = Math.random() * Math.PI * 2
      pixels.push({
        x,
        y,
        dx: Math.cos(ang) * r - 28,
        dy: Math.sin(ang) * r - 65,
        ttl: 0.18 + Math.random() * 0.37,
        c: colors[i % colors.length],
        size: Math.floor(Math.random() * 3 + 2),
      })
    }
  }
  function event(e: SodaEvent) {
    const { type, x, h, points } = e,
      y = floor - h
    const good = ['can', 'heart', 'star', 'smash', 'bossHit', 'parry'].includes(type)
    const big = ['hit', 'bossHit', 'win', 'parry'].includes(type)
    if (big) {
      shake = type === 'bossHit' ? 5 : 3
      freeze = type === 'hit' ? 0.09 : 0.05
    }
    if (type === 'land' || type === 'double' || type === 'jump') burst(x, y, 5, [mint, ivory])
    if (type === 'ice') burst(x, y, 14, [ice, ivory, mint])
    if (type === 'beam') burst(x, y, 18, [gold, ivory, pink])
    if (type === 'phase') burst(run.bossX - 15, floor - run.bossHeight - 43, 27, [gold, pink, ice])
    if (type === 'win') winStart = now
    if (type === 'hit' || good)
      burst(
        x,
        y,
        big ? 27 : 10,
        type === 'hit'
          ? [pink, '#ff6847']
          : type === 'parry'
            ? [mint, ivory]
            : [gold, ivory, violet],
      )
    if (type === 'stage' || type === 'win')
      for (let i = 0; i < 9; i++)
        burst(50 * i + 40, 50 + Math.random() * 150, 13, [mint, gold, pink, violet])
    if (type === 'hit') tags.length = 0
    if (good) {
      const msg = type === 'parry' ? 'RETURN!' : type === 'heart' ? '+HP' : '+' + points
      const previous = tags[tags.length - 1]
      if (
        previous &&
        previous.life > 0.29 &&
        Math.abs(previous.x - x) < 54 &&
        Math.abs(previous.y - (y - 29)) < 28
      )
        tags.pop()
      tags.push({
        msg,
        x: Math.max(56, Math.min(x, 410)),
        y: Math.max(62, y - 29),
        life: 0.45,
        color: type === 'parry' ? mint : type === 'heart' ? pink : gold,
      })
    }
    if (type === 'over' || type === 'stage' || type === 'win') {
      if (run.score > best) {
        newBest = true
        best = run.score
        highScore.textContent = format(best)
        try {
          localStorage.setItem(storageKey, String(best))
        } catch {}
      }
    }
    if (type !== 'land') sound.fx(type === 'parry' ? 'smash' : type, Math.min(10, run.combo))
  }
  function hint() {
    if (run.mode !== 'running') return
    const next =
      run.zone === 2
        ? run.move === 'pair' && !run.beam
          ? 'Jump the ice, then dash in midair to return the high shot.'
          : run.items.some((i) => i.kind === 'ice' && i.x >= run.x) || run.move === 'ice'
            ? 'Jump over the ice. Dashing won’t break it.'
            : run.move === 'beam' || run.beam > 0
              ? 'Jump as the dotted line turns yellow to clear the laser.'
              : 'Dash into red shots to send them back. Six hits win!'
        : run.rush > 0
          ? 'Sugar rush! Smash bots for 5× points. Jump over spikes.'
          : run.clock < 4 && run.zone === 0
            ? 'Jump over spikes. Dash through bots.'
            : run.clock < 7 && run.zone === 0
              ? 'Go for the star with a second jump near the top.'
              : run.combo >= 4
                ? run.combo + ' in a row! Keep collecting to build your multiplier.'
                : 'Jump over spikes. Land on bots to bounce.'
    if (guide !== next) {
      guide = next
      instructions.textContent = next
    }
  }
  function ui() {
    const state = run.mode,
      running = state === 'running',
      selecting = state === 'choose'
    game.dataset.mode = state
    instructions.setAttribute('aria-live', running ? 'off' : 'polite')
    $a.hidden = $b.hidden = !selecting
    $jump.hidden = $dash.hidden = $pause.hidden = !running
    $play.hidden = running || selecting
    $again.hidden = state !== 'paused' && !(state === 'lost' && run.zone !== 0)
    $play.textContent =
      state === 'ready'
        ? 'Start run'
        : state === 'won'
          ? 'Play again'
          : state === 'paused'
            ? 'Resume'
            : run.zone
              ? 'Retry stage'
              : 'Retry'
    $a.textContent = run.zone === 0 ? 'Can magnet' : '+1 heart'
    $b.textContent = run.zone === 0 ? '+1 heart' : 'Slow shots'
    guide = ''
    if (running) {
      hint()
      screen.focus({ preventScroll: true })
      sound.music(run.zone, run.rush > 0)
      previousRush = run.rush > 0
    } else {
      sound.pause()
      instructions.textContent =
        state === 'ready'
          ? 'Raiding the fridge was easy. Now it’s chasing you.'
          : state === 'choose'
            ? 'Hearts refilled! Pick an upgrade for the next stage.'
            : state === 'paused'
              ? matchMedia('(pointer: coarse)').matches
                ? 'Tap Jump twice to reach the stars. Dash through enemies.'
                : 'Jump twice with Space. Dash with Shift. Press P to pause.'
              : state === 'won'
                ? 'Best ' + best + ' · ' + run.stats.cans + ' cans · Best chain ' + run.stats.peak
                : 'Best ' +
                  best +
                  ' · ' +
                  run.stats.stars +
                  '/6 stars · ' +
                  run.stats.peak +
                  ' in a row'
      if (state !== 'ready') (selecting ? $a : $play).focus({ preventScroll: true })
    }
    modeTime = performance.now()
  }
  function tick(at: number) {
    const dt = Math.max(0, Math.min((at - last) / 1000, 0.075))
    last = at
    const active = run.mode === 'running'
    if (active || (!still() && run.mode !== 'paused')) now += dt
    if (active) {
      freeze = Math.max(0, freeze - dt)
      if (!freeze) buffer += dt
      while (buffer >= 1 / 120 && run.mode === 'running') {
        run.step(1 / 120)
        buffer -= 1 / 120
      }
      for (const e of run.events) event(e)
      run.events.length = 0
      if (run.mode !== 'running') ui()
      else {
        if (previousRush !== run.rush > 0) {
          previousRush = run.rush > 0
          sound.music(run.zone, previousRush)
        }
        hint()
        const pct = Math.round((1 - run.cooldown / 0.96) * 100) + '%'
        $dash.style.setProperty('--charge', pct)
        $dash.classList.toggle('charging', run.cooldown > 0)
        const shot = run.incoming
        $dash.classList.toggle('timing', !!shot && run.canReturn(shot) && run.cooldown === 0)
        $jump.classList.toggle('timing', run.jumpCue)
      }
    }
    if (run.mode !== 'paused') {
      shake = Math.max(0, shake - dt * 34)
      for (let i = pixels.length - 1; i >= 0; i--) {
        const p = pixels[i]
        p.x += p.dx * dt
        p.y += p.dy * dt
        p.dy += dt * 315
        p.ttl -= dt
        if (p.ttl <= 0) pixels.splice(i, 1)
      }
      for (let i = tags.length - 1; i >= 0; i--) {
        const t = tags[i]
        t.life -= dt
        t.x -= dt * 15
        t.y -= dt * 54
        if (t.life <= 0) tags.splice(i, 1)
      }
    }
    draw()
    const celebrating = run.mode === 'won' && winTime() < finale
    if (
      run.mode === 'running' ||
      celebrating ||
      (!still() &&
        (run.mode === 'ready' || pixels.length > 0 || tags.length > 0) &&
        run.mode !== 'paused')
    )
      anim = requestAnimationFrame(tick)
  }
  function loop() {
    cancelAnimationFrame(anim)
    last = performance.now()
    buffer = 0
    shake = 0
    freeze = 0
    ui()
    tick(last)
  }
  function begin() {
    run = new SodaCourse()
    run.stage(0)
    pixels.length = tags.length = 0
    newBest = false
    loop()
  }
  function resume() {
    if (run.mode !== 'paused') return
    run.mode = 'running'
    loop()
    freeze = 0.18
  }
  function retry() {
    if (run.mode === 'lost' && run.zone > 0) {
      run.retry()
      pixels.length = tags.length = 0
      newBest = false
      loop()
    } else begin()
  }
  function pause() {
    if (run.mode !== 'running') return
    run.mode = 'paused'
    loop()
  }
  function choose(right: boolean) {
    if (run.mode !== 'choose') return
    run.choose(right)
    pixels.length = tags.length = 0
    loop()
  }
  function act(dash: boolean) {
    if (run.mode === 'ready') {
      begin()
      return
    }
    if (run.mode === 'running') {
      if (dash) run.boost()
      else run.jump()
    }
  }
  function press(target: HTMLElement, dash: boolean) {
    target.onpointerdown = (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      act(dash)
    }
    target.onclick = (e) => {
      if (e.detail === 0) act(dash)
    }
  }
  press($jump, false)
  press($dash, true)
  press(screen, false)
  $a.onclick = () => choose(false)
  $b.onclick = () => choose(true)
  $play.onclick = () => (run.mode === 'paused' ? resume() : retry())
  $pause.onclick = pause
  $again.onclick = begin
  $sound.onclick = () => {
    sound.toggle()
    $sound.title = sound.enabled ? 'Turn sound off' : 'Turn sound on'
    $sound.setAttribute('aria-pressed', String(sound.enabled))
    if (run.mode === 'running') {
      sound.music(run.zone, run.rush > 0)
      screen.focus({ preventScroll: true })
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const key = e.code
    if (key === 'KeyF' && !e.repeat && !$expand.hidden) {
      void toggleFullScreen()
      return
    }
    if (key === 'KeyP') {
      e.preventDefault()
      if (!e.repeat) run.mode === 'paused' ? resume() : pause()
      return
    }
    if (key === 'Tab' || key === 'Escape') return
    if (run.mode === 'choose' && (key === 'Digit1' || key === 'Digit2')) {
      if (!e.repeat) choose(key === 'Digit2')
      return
    }
    const dash = ['KeyX', 'ShiftRight', 'ShiftLeft', 'ArrowRight', 'KeyD'].includes(key)
    const jump = ['KeyW', 'ArrowUp', 'Space', 'Enter'].includes(key)
    if (!dash && !jump) return
    if ((key === 'Enter' || key === 'Space') && e.target instanceof HTMLButtonElement) {
      if (
        e.repeat ||
        ((run.mode === 'choose' || run.mode === 'lost') && performance.now() - modeTime < 260)
      )
        e.preventDefault()
      return
    }
    if (run.mode !== 'running' && run.mode !== 'ready') return
    e.preventDefault()
    if (!e.repeat) act(dash)
  })
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  reduced.addEventListener('change', () => {
    if (run.mode === 'ready') loop()
  })
  loop()
})()
