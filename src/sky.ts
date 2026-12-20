// Build each diorama on first visit. Only the small animated lights, rain and
// reflections need pixel work on every frame. All other layers scroll as strips.
const drawSodaSky = (() => {
  type Brush = CanvasRenderingContext2D
  type Paint = (x: number, y: number, w: number, h: number, c: string) => void
  const round = Math.round
  const mod = (a: number, b: number) => ((a % b) + b) % b
  const pen =
    (ctx: Brush): Paint =>
    (x, y, w, h, c) => {
      ctx.fillStyle = c
      ctx.fillRect(round(x), round(y), round(w), round(h))
    }
  function strip(width: number, fn: (p: Paint) => void) {
    const layer = document.createElement('canvas')
    layer.width = width
    layer.height = 270
    fn(pen(layer.getContext('2d')!))
    return layer
  }
  function bands(p: Paint, top: number, bottom: number, stops: number[], step = 4) {
    for (let y = top; y < bottom; y += step) {
      const pos = ((y - top) * (stops.length - 1)) / (bottom - top)
      const i = Math.floor(pos)
      const rgb = [16, 8, 0].map((bit) => {
        const a = (stops[i] >> bit) & 255,
          b = (stops[i + 1] >> bit) & 255
        return round(a + (b - a) * (pos - i))
      })
      p(0, y, 480, Math.min(step, bottom - y), 'rgb(' + rgb.join(',') + ')')
    }
  }
  function disc(p: Paint, cx: number, cy: number, r: number, c: string, cut = false) {
    for (let y = -r; y <= r; y++) {
      const half = round(Math.sqrt(r * r - y * y))
      if (!cut || y < 5 || y % 8 > 1 + y / 16) p(cx - half, cy + y, half * 2 + 1, 1, c)
    }
  }
  function light(p: Paint, x: number, y: number, c: string) {
    p(x - 2, y, 5, 1, c)
    p(x, y - 2, 1, 5, c)
  }
  function sign(p: Paint, x: number, y: number, type: number) {
    const aqua = '#70e6ef',
      pink = '#ff8bc6'
    const tint = type === 1 ? aqua : pink
    const w = type === 0 ? 64 : 40
    p(x + 7, y + 24, 3, 30, '#29215b')
    p(x + w - 10, y + 24, 3, 30, '#29215b')
    p(x - 3, y - 3, w + 6, 32, '#c258f031')
    p(x, y, w, 27, '#271d53')
    p(x + 2, y + 2, w - 4, 23, tint)
    p(x + 3, y + 3, w - 6, 21, '#482a7a')
    p(x + 4, y + 4, w - 8, 19, '#312053')
    if (!type) {
      // Six original marquee glyphs, three columns by five rows.
      ;['25755', '65655', '34443', '25755', '65556', '74647'].forEach((letter, i) => {
        for (let j = 0; j < 5; j++)
          for (let k = 0; k < 3; k++)
            if (Number(letter[j]) & (4 >> k))
              p(x + 9 + i * 8 + k * 2, y + 7 + j * 2, 2, 2, i % 2 ? pink : aqua)
      })
      p(x + 9, y + 19, 46, 1, '#a966da')
    } else if (type === 1) {
      p(x + 11, y + 7, 18, 10, aqua)
      p(x + 9, y + 9, 6, 10, aqua)
      p(x + 25, y + 9, 6, 10, aqua)
      p(x + 11, y + 12, 6, 2, '#363069')
      p(x + 13, y + 10, 2, 6, '#363069')
      p(x + 24, y + 13, 2, 2, '#702975')
      p(x + 27, y + 10, 2, 2, '#702975')
    } else if (type === 2) {
      for (let j = -5; j <= 5; j++) {
        const d = 6 - Math.abs(j)
        p(x + 10 + d, y + 13 + j, 4, 1, pink)
        p(x + 19 + d, y + 13 + j, 4, 1, pink)
      }
    } else {
      for (let i = 0; i < 3; i++) {
        p(x + 9 + 8 * i, y + 10 - 2 * i, 5, 8 + 2 * i, i === 2 ? aqua : pink)
        p(x + 9 + 8 * i, y + 11 - 2 * i, 5, 1, '#e2a5f6')
      }
    }
  }
  function makeZone(zone: number) {
    let seed = 98126 + zone
    const rand = (n: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor((seed * n) / 4294967296)
    }
    const day = zone === 0,
      night = zone === 1
    const horizon = day ? 170 : 199
    const sky = strip(480, (p) => {
      if (day) {
        bands(p, 0, 174, [0x7367d4, 0xba8bea, 0xf6acc3, 0xffc599, 0xffdd97], 6)
        disc(p, 346, 108, 57, '#ffd27732')
        disc(p, 346, 108, 47, '#ffe37f58')
        disc(p, 346, 108, 39, '#fff3b1', true)
        bands(p, 170, 222, [0xf9aa9a, 0xb380c5, 0x634999], 3)
        for (let i = 0; i < 120; i++) {
          const x = rand(480),
            y = 171 + rand(48)
          p(x, y, 5 + rand(15), 1, i % 2 ? '#58389248' : '#ffddd84a')
        }
      } else if (night) {
        bands(p, 0, 222, [0x22205e, 0x453485, 0x7363d5, 0xdd68bf, 0x4b2c88])
        disc(p, 144, 59, 39, '#85e3ff15')
        disc(p, 144, 59, 31, '#a6affb23')
        disc(p, 144, 59, 22, '#b6def9')
        disc(p, 150, 54, 19, '#58489a')
        bands(p, 199, 222, [0x75399a, 0x312a6d])
      } else {
        bands(p, 0, 222, [0x161436, 0x252055, 0x473182, 0x873f91])
        for (let i = 0; i < 310; i++) {
          const x = rand(480),
            y = 146 - x * 0.28 + rand(48) - 24
          const r = 3 + rand(16)
          p(x, y, r, 2 + rand(6), i % 2 ? '#af7ffa13' : '#727ee718')
        }
        for (let i = 0; i < 315; i++)
          p(rand(480), rand(185), 1, 1, ['#a878ef', '#ede0ff', '#7377d5'][i % 3])
        // A ringed moon and the limb of the planet below.
        for (let i = -51; i <= 51; i++) p(141 + i, 78 - i * 0.22, 1, 3, '#c783b6')
        disc(p, 141, 81, 29, '#f2af96')
        for (let i = -26; i < 29; i++) {
          const half = Math.floor(Math.sqrt(29 * 29 - i * i))
          const hue = i > 11 ? '#ab539a' : i > 4 ? '#ce6b9f' : i > -13 ? '#ee8f96' : '#fba897'
          p(141 - half, 81 + i, 2 * half + 1, 1, hue)
        }
        for (let i = -51; i <= 51; i++) {
          const y = 81 - i * 0.22 + Math.sqrt(1 - (i / 51) ** 2) * 8
          p(141 + i, y, 1, 5, '#8a4788')
          p(141 + i, y, 1, 2, '#ffd1aa')
        }
        for (let x = 0; x < 480; x += 2) {
          const y = round(141 + (x - 230) ** 2 / 1230)
          p(x, y - 12, 2, 16, '#72d4f428')
          p(x, y - 6, 2, 9, '#6afffb52')
          p(x, y - 2, 2, 4, '#9ff3ed')
          p(x, y + 2, 2, 9, '#50c0d5')
          p(x, y + 11, 2, 90, '#3981c2')
          p(x, y + 31, 2, 75, '#394daa')
          p(x, y + 51, 2, 64, '#37367e')
          const ice = 6 * Math.cos(x * 0.079) + 5 * Math.sin(x * 0.14) + 2 * Math.cos(x * 0.45)
          if (ice > 0) p(x, y + 10, 2, Math.floor(2 * ice), '#4fbdc8')
          if (ice < 3) p(x, y + 32, 2, round(9 - ice), '#4184bf')
          if (x % 10 === 0) p(x, y + 4 + rand(32), rand(27) + 6, rand(3) + 1, '#b6eafa8a')
          if (x % 16 === 0) p(x, y + 31 + rand(27), rand(22) + 8, 2, '#99caeb5c')
        }
        for (let x = 0; x < 480; x += 2) {
          const y = round(141 + (x - 230) ** 2 / 1230)
          if (Math.sin(x * 0.039) > 0.1) p(x, y + 43 + Math.sin(x * 0.034) * 11, 2, 2, '#acdbef60')
        }
      }
    })
    const high = strip(720, (p) => {
      if (zone === 2) {
        // An orbital array in the distance, above the play area.
        for (const cx of [48, 415]) {
          p(cx - 19, 55, 38, 2, '#897dc8')
          for (const dx of [-18, 6]) {
            p(cx + dx, 52, 12, 8, '#9994e6')
            for (let i = 0; i < 3; i++)
              for (let j = 0; j < 2; j++) p(cx + dx + 1 + i * 4, 53 + j * 3, 3, 3, '#5353a2')
          }
          p(cx - 1, 46, 2, 6, '#b296b7')
          p(cx - 3, 47, 6, 2, '#ebbbbe')
          p(cx - 4, 51, 8, 9, '#8065ac')
          p(cx - 4, 52, 6, 6, '#c696ce')
          p(cx - 2, 60, 4, 2, '#e5909a')
        }
        return
      }
      for (let i = 0; i < 10; i++) {
        const x = 12 + i * 70,
          y = 42 + rand(78)
        const fill = night ? '#60559289' : '#ffdfbd'
        const shade = night ? '#443b8283' : '#feafab'
        const w = rand(29) + 27
        p(x, y, w, 4, fill)
        p(x + 8, y - 4, w - 15, 4, fill)
        p(x + 15, y - 7, 9, 3, fill)
        p(x + 3, y + 3, w, 3, shade)
        p(x + 13, y + 6, w + 5, 1, shade)
        p(x - 6, y + 5, 7, 1, fill)
      }
    })
    function town(front: boolean) {
      return strip(720, (p) => {
        const signs: { x: number; y: number; type: number }[] = []
        const wall = day ? (front ? '#725397' : '#bb779f') : front ? '#322460' : '#574198'
        const side = day ? (front ? '#574883' : '#aa719e') : front ? '#241f54' : '#47358b'
        const rim = day ? (front ? '#e2939d' : '#e58e9a') : front ? '#9164c5' : '#7956ad'
        const w = front ? 30 : 15
        for (let x = 0; x < 720; x += w) {
          const tall = rand(5) === 1
          const h = day
            ? front
              ? 12 + rand(25)
              : 21 + rand(34)
            : front
              ? 31 + rand(53)
              : 76 + rand(37)
          const y = horizon - h - (tall ? 16 : 0)
          p(x, y, w, horizon - y, wall)
          p(x, y, front ? 9 : 4, horizon - y, side)
          p(x + w - 2, y, 2, horizon - y, rim)
          p(x + 4, y - 3, w - 7, 4, wall)
          if (tall) {
            p(x + 6, y - 7, w - 12, 6, wall)
            p(x + 7, y - 16, 1, 12, side)
            p(x + 7, y - 16, 1, 2, '#ffccae')
          }
          for (let j = 0; j < 2; j++) p(x + 2 + rand(w - 9), y - 1 - rand(5), 4, 5, side)
          for (let b = y + 5; b < horizon - 2; b += 6)
            for (let a = 3; a < w - 3; a += 5) {
              const hue =
                rand(8) < (front ? 2 : 1)
                  ? day
                    ? '#ffc591'
                    : rand(2)
                      ? '#b664c5'
                      : '#4ea1cc'
                  : side
              p(x + a, b, front ? 3 : 2, front ? 3 : 2, hue)
            }
          if (night && front) {
            if ((x / 30) % 6 === 1) signs.push({ x: x - 5, y: y - 31, type: Math.floor(x / 180) })
            if (x % 90 === 0) p(x + w - 6, y + 4, 2, h - 7, x % 180 ? '#66bace' : '#ef6eb6')
            p(x, y, w, 2, x % 90 ? '#9d68e4' : '#dd67ab')
            if (x % 60 === 0) p(x + 4, horizon, 4, 6, x % 120 ? '#3c94c2' : '#c064aa')
          }
          if (front) p(x, horizon, w - 1, rand(13) + 3, day ? '#47398756' : '#36215978')
        }
        signs.forEach((s) => sign(p, s.x, s.y, s.type))
      })
    }
    const far = zone === 2 ? null : town(false),
      near = zone === 2 ? null : town(true)
    const arch = day
      ? strip(480, (p) => {
          // Inverse cosh produces the tapered sides of the Gateway Arch.
          for (let d = 0; d < 96; d++) {
            const x = round(16 * Math.acosh(1 + d / 4.4))
            const w = round(3 + (6 * d) / 96)
            const gap = round(16 * Math.acosh(1 + Math.max(0, d - 3) / 4.4))
            for (const sign of [-1, 1]) {
              const l = sign === -1 ? 161 - x - w : 161 + gap
              const width = x - gap + w
              p(l, 74 + d, width, 1, '#695996')
              p(l + width - 2, 74 + d, 2, 1, '#ffcc9b')
              if (width >= 5) p(l + 1, 74 + d, 1, 1, '#a085b4')
            }
          }
        })
      : null
    const rail = strip(480, (p) => {
      const dark = day ? '#493671' : '#24204e'
      for (let x = 0; x < 480; x += 48) {
        p(x, 202, 4, 20, dark)
        p(x + 1, 205, 1, 15, '#9983ce')
        if (zone === 2) {
          p(x + 3, 196, 19, 12, '#433776')
          p(x + 5, 197, 15, 8, '#19173a')
          p(x + 6, 198, 13, 6, '#6092c7')
          p(x + 12, 198, 1, 6, dark)
          p(x + 6, 201, 13, 1, dark)
        }
      }
      p(0, 202, 480, 2, dark)
      p(0, 201, 480, 1, day ? '#ffc69b' : '#6baada')
      p(0, 216, 480, 2, dark)
    })
    const deck = strip(480, (p) => {
      const accent = ['#ffa252', '#f879db', '#59e5e4'][zone]
      const lip = ['#ffdaa3', '#72ebef', '#cbf9ff'][zone]
      p(0, 222, 480, 48, '#251b44')
      p(0, 222, 480, 3, lip)
      p(0, 225, 480, 4, ['#e8837a', '#7756c9', '#5f85c9'][zone])
      for (let x = 0; x < 480; x += 48) {
        p(x, 225, 2, 4, '#473665')
        p(x + 3, 225, 23, 1, '#ffe4ee6a')
        p(x + 1, 231, 46, 31, '#48386c')
        p(x + 2, 232, 44, 28, '#342956')
        p(x + 6, 234, 36, 6, '#201935')
        for (let j = 0; j < 3; j++) p(x + 9 + j * 11, 235, 8, 3, accent)
        p(x + 6, 243, 36, 13, '#2b204d')
        for (let j = 0; j < 4; j++) p(x + 11 + j * 7, 246, 3, 7, '#413369')
      }
    })
    return { sky, high, far, near, arch, rail, deck }
  }
  const cache: ReturnType<typeof makeZone>[] = []
  return (ctx: Brush, zone: number, distance: number, seconds: number, rush: number): void => {
    const scene = cache[zone] ?? (cache[zone] = makeZone(zone))
    const p = pen(ctx)
    const tile = (layer: HTMLCanvasElement, dx: number) => {
      const x = -mod(round(dx), layer.width)
      ctx.drawImage(layer, x, 0)
      if (x + layer.width < 480) ctx.drawImage(layer, x + layer.width, 0)
    }
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(scene.sky, 0, 0)
    tile(scene.high, distance * 0.032 + seconds * 2)
    for (let i = 0; i < 12; i++) {
      const x = (31 + i * 127) % 480,
        y = 29 + ((i * 43) % 54)
      if (zone === 2 && Math.hypot(x - 141, y - 81) < 31) continue
      if ((i + Math.floor(seconds * 3)) % 8 === 0) light(p, x, y, '#fff2daaa')
      else p(x, y, 1, 1, '#ffebebb2')
    }
    if (scene.far) tile(scene.far, distance * 0.068)
    if (scene.near) tile(scene.near, distance * 0.145)
    if (scene.arch) tile(scene.arch, distance * 0.014)
    if (zone === 0) {
      for (let i = 0; i < 40; i++) {
        const x = 344 + Math.sin(i * 523 + seconds * 0.52) * (15 + i * 0.94)
        p(x, 171 + ((i * 13) % 30), 2 + (i % 9), 1, i % 2 ? '#ffefaa' : '#ffd596')
      }
    }
    if (zone === 1) {
      for (let i = 0; i < 100; i++) {
        const x = mod(i * 97 - distance * 0.18 - seconds * 40, 480)
        const y = mod(i * 541 + seconds * (103 + 12 * (i % 3)), 230) - 10
        p(x, y, 1, 4, '#acdbff52')
        p(x - 1, y + 4, 1, 3, '#9bbef947')
      }
    }
    if (zone === 2) {
      // A faint star trail crosses only the high sky.
      const t = seconds % 8
      if (t < 1.65) {
        for (let i = 0; i < 8; i++)
          p(422 - 98 * t + i * 4, 12 + 34 * t - i * 1.4, 4, 1, i < 4 ? '#fcd4ff99' : '#e5afff44')
        light(p, 422 - 98 * t, 12 + 34 * t, '#fffada')
      }
    }
    tile(scene.rail, distance * 0.52)
    if (rush > 0) {
      ctx.globalAlpha = Math.min(1, rush) * 0.46
      for (let i = 0; i < 17; i++)
        p(
          mod(i * 103 - seconds * 550, 560) - 70,
          40 + ((i * 49) % 177),
          14 + i * 3,
          1,
          i % 2 ? '#ffe794' : '#aaf9ff',
        )
      ctx.globalAlpha = 1
    }
    tile(scene.deck, distance)
    ctx.restore()
  }
})()
