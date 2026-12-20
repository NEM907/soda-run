// The scenery around the game never scrolls. Repaint only when the viewport changes.
;(() => {
  const city = document.querySelector<HTMLCanvasElement>('#city')!
  const ctx = city.getContext('2d')!
  function paint() {
    const pixel = Math.max(2, Math.round(window.innerHeight / 310))
    const width = (city.width = Math.ceil(window.innerWidth / pixel))
    const height = (city.height = Math.ceil(window.innerHeight / pixel))
    let seed = 71
    const random = (limit: number) => {
      seed = (seed * 16807) % 2147483647
      return Math.floor((seed / 2147483647) * limit)
    }
    function rect(x: number, y: number, w: number, h: number, color: string) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    for (let i = 0; i < (width * height) / 430; i++) {
      const x = random(width),
        y = random(height)
      const color = ['#b0a5fa70', '#ffd6d890', '#8679fa99'][random(3)]
      if (i % 13 === 0) {
        rect(x - 1, y, 3, 1, color)
        rect(x, y - 2, 1, 5, color)
        rect(x, y, 1, 1, '#fff7e6')
      } else rect(x, y, 1, 1, color)
    }
    function skyline(layer: number, building: string, lamps: string[]) {
      let x = -3
      while (x < width) {
        const w = 7 + random(16) + layer * 3
        const h = Math.round(height * (0.12 - layer * 0.04 + random(22 - 4 * layer) / 100))
        const y = height - h
        rect(x, y, w, h, building)
        if (random(3) === 1) {
          rect(x + 2, y - 3, w - 4, 3, building)
          rect(x + 4, y - 10, 1, 8, building)
          rect(x + 4, y - 10, 1, 1, '#ff90a4aa')
        }
        for (let row = y + 3; row < height; row += 4) {
          for (let col = x + 2; col < x + w - 2; col += 4) {
            if (random(5) < 2) rect(col, row, 2, 2, lamps[random(lamps.length)])
          }
        }
        x += w + random(4)
      }
    }
    skyline(0, '#402b68', ['#594082', '#594082', '#73548f'])
    skyline(1, '#281e4b', ['#44356f', '#44356f', '#75568a', '#995e91'])
    skyline(2, '#191531', ['#322955', '#51407b', '#f1938966'])
  }
  paint()
  window.addEventListener('resize', paint)

  // Use the collectible itself as the tab icon, without a separate image file.
  const icon = document.createElement('canvas')
  icon.width = icon.height = 32
  drawSodaSprite(icon.getContext('2d')!, 'can', 16, 28, 0.5)
  document.querySelector<HTMLLinkElement>('#favicon')!.href = icon.toDataURL()
})()
