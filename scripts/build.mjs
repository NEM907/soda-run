import { readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8').trimEnd()
// These are classic scripts so a downloaded game can be opened via file://.
// Explicit ordering makes the renderer, sound and simulation available to arcade.
const modules = ['sky', 'sprites', 'soundtrack', 'run', 'cabinet', 'arcade']
const code = modules.map((name) => read('dist/' + name + '.js')).join('\n;\n')
const html = read('src/index.html')
  .replace('<!-- LICENSE -->', () => '<!--\n' + read('LICENSE') + '\n-->')
  .replace('<!-- STYLE -->', () => '<style>\n' + read('src/style.css') + '\n</style>')
  .replace('<!-- GAME -->', () => '<script>\n' + code + '\n</script>')
writeFileSync('dist/index.html', html + '\n')
console.log('Soda Run is ready. Open dist/index.html in your browser.')
