import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const port = Number(process.env.PORT || 4173)
const server = createServer(async (request, response) => {
  const path = request.url?.split('?')[0]
  if (!['/', '/index.html'].includes(path)) {
    response.writeHead(404).end()
    return
  }
  try {
    const game = await readFile('dist/index.html')
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    response.end(game)
  } catch {
    response.writeHead(503).end('Run npm run build to create the game.')
  }
})
server.listen(port, '127.0.0.1', () => console.log('Play at http://127.0.0.1:' + port))
