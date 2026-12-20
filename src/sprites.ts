// Integer coordinates throughout. A sprite's anchor is its bottom center.
function drawSodaSprite(
  ctx: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  seconds: number,
  pose = 'idle',
  phase = 1,
): void {
  const ink = '#21162f',
    black = '#16122a',
    iron = '#494061',
    steel = '#8e93bf'
  const milk = '#fff4d9',
    white = '#fffefa',
    cyan = '#81fff5',
    sky = '#70d5fe'
  const purple = '#8852eb',
    iris = '#b89aff',
    grape = '#4f319b'
  const gold = '#ffca38',
    orange = '#f78a25',
    lemon = '#fff393'
  const red = '#fb384c',
    rose = '#ff949b',
    wine = '#a51842',
    pink = '#ff5c9c'
  const tick = Math.floor(seconds * 12),
    pulse = Math.round(Math.sin(seconds * 6))
  let left = Math.round(x),
    top = Math.round(y)
  function place(w: number, h: number) {
    left -= Math.floor(w / 2)
    top -= h
  }
  function r(i: number, j: number, w: number, h: number, col: string) {
    ctx.fillStyle = col
    ctx.fillRect(left + i, top + j, w, h)
  }
  // Chamfered corners with stepped pixel runs.
  function b(i: number, j: number, w: number, h: number, col: string, d = 2) {
    r(i, j + d, w, h - 2 * d, col)
    for (let n = 0; n < d; n++) {
      r(i + d - n, j + n, w - 2 * (d - n), 1, col)
      r(i + d - n, j + h - n - 1, w - 2 * (d - n), 1, col)
    }
  }
  function shine(i: number, j: number, n = 2) {
    r(i - n, j, 2 * n + 1, 1, white)
    r(i, j - n, 1, 2 * n + 1, white)
  }
  function jet(i: number, j: number, h: number) {
    const len = h - ((tick + i) % 3)
    r(i - 4, j, 8, 3, red)
    r(i - 3, j, 6, len - 2, orange)
    r(i - 2, j, 4, len, gold)
    r(i - 1, j, 2, len - 2, white)
  }
  function wheel(i: number, j: number, shade: string) {
    b(i, j, 12, 11, ink, 3)
    b(i + 2, j + 2, 8, 7, shade)
    b(i + 4, j + 3, 5, 5, iron, 1)
    r(i + 5, j + 4, 2, 2, ink)
    r(i + [2, 5, 8, 5][tick % 4], j + [5, 2, 5, 8][tick % 4], 2, 1, white)
  }
  function angry(i: number, j: number, gap: number) {
    for (const side of [0, 1]) {
      const a = i + side * gap
      r(a, j, 5, 5, red)
      r(a + 1, j, 3, 3, white)
      r(a - 1, j - 1, 7, 2, black)
      for (let n = 0; n < 4; n++) r(a + (side ? 5 - 2 * n : 2 * n - 1), j - 3 + n, 2, 2, orange)
    }
  }
  const original = ctx.fillStyle
  switch (kind) {
    case 'bot': {
      place(44, 50)
      const boost = pose === 'dash' || pose === 'rush',
        soar = pose === 'jump' || pose === 'double'
      const win = pose === 'win',
        hurt = pose === 'hurt',
        spin = pose === 'double'
      const dx = boost ? 3 : hurt ? -2 : 0,
        dy = hurt ? 3 : boost ? 2 : win || soar ? 0 : pulse > 0 ? 1 : 0
      const trim = boost ? gold : iris,
        shell = boost ? orange : purple
      for (const a of [6, 26]) {
        if (soar) jet(a + 6, 44, 6)
        wheel(a, soar ? 34 : 39, trim)
      }
      b(6, 27, 31, 16, ink, 3)
      r(9, 30, 25, 10, shell)
      r(9, 37, 25, 3, grape)
      r(12, 38, 20, 1, trim)
      b(18, 31, 14, 6, ink, 1)
      for (let k = 0; k < 3; k++) r(20 + k * 4, 33, 2, 2, k === tick % 3 ? white : gold)
      if (boost) {
        b(6, 31, 10, 10, ink)
        r(8, 33, 6, 6, steel)
        r(8, 34, 4, 4, iron)
        r(3, 32, 5, 8, red)
        r(1, 33, 7, 6, orange)
        r(tick % 2, 34, 8, 4, gold)
        r(4, 35, 4, 2, white)
      } else {
        b(3, 31, 11, 10, ink)
        b(5, 33, 7, 6, milk, 1)
        r(6, 37, 4, 2, trim)
      }
      // Tilt the aerial into the wind when the booster fires.
      left += dx
      top += dy
      const a = boost ? 6 : spin ? 23 : 13 + pulse
      r(a + 2, 4, 2, 6, ink)
      if (boost) r(a + 3, 6, 8, 3, ink)
      b(a, 0, 7, 6, ink, 1)
      r(a + 1, 1, 5, 4, boost ? cyan : gold)
      r(a + 2, 1, 2, 2, white)
      b(3, 7, 36, 25, ink, 5)
      b(5, 9, 32, 21, shell, 4)
      b(9, 9, 28, 21, milk, 4)
      r(12, 9, 19, 2, white)
      r(9, 23, 4, 4, trim)
      r(12, 28, 22, 2, '#e9cdae')
      b(12, 12, 24, 15, ink, 3)
      b(14, 14, 20, 11, black)
      r(16, 13, 5, 1, iron)
      r(14, 14, 2, 1, iron)
      b(2, 14, 9, 13, ink)
      b(4, 16, 5, 9, gold, 1)
      r(5, 17, 1, 6, lemon)
      r(7, 18, 1, 5, orange)
      for (const eye of [17, 29]) {
        if (hurt) {
          for (let n = 0; n < 5; n++) {
            r(eye + n, 16 + n, 1, 1, rose)
            r(eye + 4 - n, 16 + n, 1, 1, rose)
          }
        } else if (spin || win) {
          r(eye, 17, 5, 2, cyan)
          r(eye - 1, 19, 2, 2, cyan)
          r(eye + 4, 19, 2, 2, cyan)
        } else if (boost) {
          r(eye, 16, 4, 2, gold)
          r(eye + 2, 18, 4, 2, lemon)
          r(eye, 20, 4, 2, gold)
        } else {
          const blink = tick % 36 === 29
          r(eye, blink ? 19 : 16, 4, blink ? 2 : 5, cyan)
          if (!blink) r(eye, 16, 2, 2, white)
        }
      }
      r(15, 22, 4, 1, pink)
      r(30, 22, 3, 1, pink)
      if (hurt || pose === 'jump') r(23, 21, 3, 3, rose)
      else {
        r(21, 21, 2, 2, milk)
        r(26, 21, 2, 2, milk)
        r(23, 23, 3, 1, milk)
      }
      if (tick % 4 < 2) r(31, 28, 2, 1, grape)
      left -= dx
      top -= dy
      const wave = win || spin || (pose === 'idle' && tick % 44 < 9)
      const handY = wave ? 23 + pulse : boost ? 30 : 32 + dy
      b(33, handY, 11, 9, ink)
      b(35, handY + 2, 7, 5, milk, 1)
      r(35, handY + 6, 5, 1, trim)
      if (wave) {
        b(38, handY - 4, 5, 8, ink, 1)
        r(39, handY - 2, 2, 5, milk)
      }
      break
    }
    case 'slug': {
      place(38, 31)
      wheel(3, 20, steel)
      wheel(23, 20, steel)
      const h = tick % 3 === 0 ? 1 : 0
      b(24, 5, 13, 16, ink)
      r(27, 7, 7, 12, wine)
      r(28, 8, 6, 2, red)
      r(28, 13, 6, 2, red)
      b(2, h, 30, 23, ink, 4)
      b(4, 2 + h, 26, 19, wine, 3)
      b(4, 2 + h, 24, 15, red, 3)
      r(7, 3 + h, 15, 2, rose)
      b(4, 6 + h, 22, 12, black)
      angry(7, 10 + h, 11)
      b(0, 18, 37, 6, ink, 1)
      r(2, 20, 32, 2, steel)
      for (let a = 6; a <= 20; a += 5) r(a, 20, 2, 2, iron)
      r(29, 19, 4, 3, gold)
      break
    }
    case 'drone': {
      place(44, 28)
      for (const a of [8, 36]) {
        const w = 8 - (tick % 3)
        r(a - 2, 2, 4, 11, ink)
        b(a - w, 0, 2 * w, 4, ink, 1)
        r(a - w + 2, 1, w + 1, 1, rose)
        b(a - 6, 7, 12, 13, ink)
        b(a - 4, 9, 8, 8, pink, 1)
        r(a - 4, 11, 8, 3, wine)
        r(a - 3, 19, 5, 2, sky)
      }
      b(7, 5, 30, 21, ink, 4)
      b(9, 7, 26, 17, wine, 3)
      b(9, 7, 25, 14, red)
      r(13, 7, 16, 2, rose)
      b(10, 10, 22, 11, black)
      angry(13, 14, 11)
      r(17, 22, 8, 6, ink)
      r(19, 24, 4, 2, tick % 4 < 2 ? pink : gold)
      break
    }
    case 'spikes': {
      place(36, 21)
      for (const a of [6, 18, 30]) {
        for (let n = 0; n < 6; n++) {
          r(a - n - 1, n * 3, 2 * n + 2, 3, ink)
          if (n > 0) r(a - n, n * 3 + 1, 2 * n, 3, red)
          if (n > 1) {
            r(a - n + 1, n * 3 + 1, n - 1, 3, white)
            r(a + 1, n * 3 + 1, n - 1, 3, wine)
          }
        }
      }
      r(0, 16, 36, 5, ink)
      r(2, 17, 32, 2, steel)
      for (let a = 5; a < 36; a += 9) r(a, 17, 4, 2, red)
      break
    }
    case 'can': {
      place(16, 24)
      b(1, 0, 14, 24, ink, 1)
      b(0, 3, 16, 18, ink)
      r(3, 2, 10, 20, milk)
      r(3, 3, 10, 18, orange)
      r(2, 5, 12, 14, orange)
      r(2, 5, 10, 13, gold)
      r(4, 3, 7, 1, lemon)
      r(2, 5, 2, 9, lemon)
      r(8, 5, 4, 2, ink)
      r(6, 7, 4, 2, ink)
      r(4, 9, 4, 2, ink)
      r(3, 11, 10, 2, ink)
      r(8, 13, 3, 2, ink)
      r(6, 15, 3, 2, ink)
      r(5, 17, 2, 1, ink)
      r(3, 20, 10, 1, steel)
      if (tick % 11 < 4) shine(3, 4, tick % 11 === 1 ? 3 : 2)
      break
    }
    case 'star': {
      place(28, 28)
      const star = [
        1, 2, 2, 3, 3, 4, 4, 5, 5, 12, 14, 14, 13, 12, 11, 10, 9, 8, 8, 8, 9, 9, 9, 10, 10, 10, 10,
        9,
      ]
      for (let n = 0; n < star.length; n++) {
        const w = star[n],
          gap = n < 22 ? 0 : Math.floor((n - 22) * 1.5)
        for (const a of [0, 1]) {
          const u = Math.max(0, w - gap)
          if (!u) continue
          const i = a ? 14 + gap : 14 - w
          r(i, n, u, 1, ink)
          if (n < 3 || n === 9 || n >= 26 || u < 3) continue
          const inset = n < 21 ? 0 : 2
          r(i + (a ? inset : 2), n, u - 2 - inset, 1, n < 11 ? lemon : n < 17 ? gold : orange)
        }
      }
      r(7, 11, 14, 5, gold)
      for (const a of [10, 16]) {
        r(a, 12, 2, 5, ink)
        r(a, 12, 1, 1, white)
      }
      if (tick % 10 < 6) shine(8, 12, 3)
      else shine(20, 10, 2)
      break
    }
    case 'heart': {
      place(25, 22)
      b(0, 0, 13, 14, ink, 3)
      b(12, 0, 13, 14, ink, 3)
      r(10, 3, 5, 8, ink)
      for (let n = 0; n < 11; n++) r(n + 1, 11 + n, 23 - n * 2, 1, ink)
      b(2, 2, 9, 10, pink, 2)
      b(14, 2, 9, 10, pink, 2)
      r(8, 5, 9, 5, pink)
      for (let n = 0; n < 10; n++) r(3 + n, 10 + n, 19 - 2 * n, 1, n < 5 ? red : wine)
      r(4, 5, 2, 4, white)
      r(6, 4, 3, 2, white)
      if (tick % 12 < 5) shine(19, 6)
      break
    }
    case 'ice': {
      place(38, 34)
      const blue = '#276ace',
        aqua = '#16bde4'
      // Powder skims along the deck behind the sliding block.
      for (let k = 0; k < 5; k++) {
        const drift = (tick * 3 + k * 7) % 17
        r(32 + drift, 31 - k * 3, 9 - k, 2, k % 2 ? sky : white)
      }
      // Three differently sized points are part of one solid silhouette.
      for (const [a, y] of [
        [8, 6],
        [29, 4],
        [18, 0],
      ]) {
        for (let j = 0; j < 8; j++) {
          r(a - j - 1, y + j * 2, 2 * j + 3, 2, ink)
          if (j >= 2) {
            r(a - j + 1, y + j * 2, j, 2, white)
            r(a + 1, y + j * 2, j - 1, 2, aqua)
          }
        }
      }
      b(0, 13, 38, 21, ink, 4)
      b(2, 15, 34, 17, blue, 3)
      b(2, 15, 30, 14, sky, 3)
      b(2, 15, 25, 11, cyan, 3)
      for (let k = 0; k < 7; k++) {
        r(9 + k * 2, 27 - k * 2, 4, 2, white)
        r(14 + k * 2, 27 - k * 2, 2, 2, aqua)
      }
      r(5, 15, 11, 2, white)
      r(3, 17, 3, 7, white)
      r(4, 29, 17, 2, aqua)
      r(26, 28, 6, 2, cyan)
      r(32, 17, 2, 8, aqua)
      shine(26, 22, 2 + (tick % 3))
      break
    }
    case 'bolt': {
      place(21, 18)
      b(0, 0, 18, 18, ink, 5)
      r(12, 3, 8, 3, ink)
      r(14, 7, 7, 4, ink)
      r(12, 12, 8, 3, ink)
      b(2, 2, 14, 14, red, 4)
      r(13, 8, 7, 2, pink)
      b(4, 4, 10, 10, tick % 3 ? orange : pink, 3)
      b(5, 6, 6, 6, lemon)
      r(5, 7, 4, 4, white)
      break
    }
    case 'fridge': {
      place(78, 101)
      const freeze = pose === 'freeze',
        beam = pose === 'beam'
      const lit = pose === 'charge' || freeze || beam,
        damaged = pose === 'hit',
        dead = pose === 'dead'
      const hot = phase >= 3 && !dead,
        glow = freeze ? cyan : beam ? lemon : pink
      const hull = damaged ? rose : dead ? steel : '#b1daf4',
        door = damaged ? '#ffcaca' : dead ? '#a0a4bf' : '#e8f7ff'
      for (const a of [16, 58]) {
        if (!dead) jet(a, 87, 14)
        b(a - 11, 78, 22, 13, ink)
        r(a - 8, 84, 16, 4, iron)
        r(a - 6, 86, 12, 2, lit ? glow : hot ? orange : sky)
      }
      b(0, 0, 78, 85, ink, 7)
      b(3, 3, 72, 79, steel, 5)
      b(3, 3, 61, 79, hull, 5)
      b(4, 3, 58, 34, door, 4)
      b(4, 42, 58, 37, door, 4)
      r(8, 4, 50, 2, white)
      r(5, 7, 3, 20, white)
      r(5, 46, 3, 24, white)
      r(2, 37, 74, 5, ink)
      r(6, 35, 54, 2, steel)
      r(64, 6, 2, 71, iron)
      if (hot) {
        r(66, 48, 10, 26, wine)
        r(3, 37, 70, 5, red)
        r(5, 38, 55, 2, gold)
        r(64, 7, 2, 29, orange)
      }
      for (let n = 0; n < 6; n++)
        r(68, 50 + n * 4, 5, 2, hot ? ((tick + n) % 3 ? orange : lemon) : iron)
      for (const j of [8, 46]) {
        b(56, j, 6, 24, ink, 1)
        r(58, j + 2, 2, 19, steel)
        r(58, j + 2, 1, 13, white)
      }
      // Freezer door with a glowing, scowling LCD face.
      b(9, 9, 44, 23, ink, 4)
      b(11, 11, 40, 19, hot ? wine : black, 3)
      for (const direction of [-1, 1]) {
        for (let n = 0; n < 7; n++) {
          const a = direction === 1 ? 34 + 2 * n : 26 - 2 * n
          const color = dead
            ? iron
            : freeze
              ? cyan
              : lit
                ? gold
                : damaged
                  ? white
                  : hot
                    ? orange
                    : red
          if (dead || damaged) {
            r(a, 14 + n * 2, 2, 3, color)
            r(a, 26 - n * 2, 2, 3, color)
          } else {
            r(a, 18 - n, 2, 3, lit ? white : hot ? gold : rose)
            r(a, 21 - n, 2, 6, color)
            if (n >= 2 && n <= 4) r(a, 21 - n, 2, 4, lit ? lemon : white)
          }
        }
      }
      b(15, 49, 33, 21, ink, 3)
      b(18, 51, 27, 17, iron, 2)
      b(21, 53, 21, 13, black, 3)
      b(24, 54, 15, 11, dead ? iron : freeze ? sky : wine, 3)
      if (!dead) {
        const p = lit ? 2 : 0
        b(26 - p, 56 - p, 11 + 2 * p, 7 + 2 * p, freeze ? cyan : lit ? gold : red)
        b(29 - p, 58 - p, 5 + 2 * p, 3 + 2 * p, lit ? white : pink, 1)
        if (beam) {
          b(21, 56, 18, 7, orange)
          r(20, 58, 18, 3, white)
          shine(31, 59, 6 + (tick % 3))
        }
      }
      // A tiny pinned note, striped magnet and repair tape.
      r(45, 57, 10, 17, steel)
      r(43, 55, 11, 17, lemon)
      r(46, 54, 5, 4, wine)
      r(47, 54, 3, 2, red)
      r(45, 61, 7, 1, orange)
      r(45, 64, 6, 1, orange)
      r(45, 67, 4, 1, orange)
      b(8, 45, 10, 7, grape, 1)
      r(9, 46, 8, 3, iris)
      for (let i = 0; i < 4; i++) r(8 + i * 2, 73 - 2 * i, 3, 5, orange)
      for (let i = 0; i < 4; i++) r(8 + i * 2, 67 + 2 * i, 3, 5, gold)
      if (phase >= 2) {
        // A split under the hinge branches across the lower door.
        for (const [i, j, w, h] of [
          [39, 42, 3, 4],
          [36, 45, 5, 2],
          [38, 47, 3, 3],
          [41, 49, 2, 3],
          [43, 51, 3, 2],
          [43, 45, 4, 2],
          [46, 43, 3, 2],
        ]) {
          r(i, j, w, h, iron)
        }
        for (let k = 0; k < 4; k++) {
          r(7 + k * 2, 34 - k * 2, 3, 2, ink)
          if (hot) r(50 + k * 2, 30 + k * 2, 3, 2, wine)
        }
        if (!dead && tick % 8 < 4) {
          const reach = tick % 4
          r(4, 32, 5, 2, cyan)
          r(2, 30, 4, 2, white)
          r(3, 27, 2, 4, cyan)
          r(-2 - reach, 26, 6 + reach, 2, white)
          shine(-3 - reach, 26)
        }
      }
      if (lit) {
        r(6, 38, 53, 2, glow)
        shine(13, 7, 3)
        shine(50, 31, 3)
      }
      break
    }
  }
  ctx.fillStyle = original
}
