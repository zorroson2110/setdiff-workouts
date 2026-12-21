import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
const read = p => readFileSync(p, 'utf8')
const script = read('index.js') + '\n' + read('web/app.js')
if (/<\/script/i.test(script)) throw Error('Unsafe closing tag in script')
mkdirSync('docs', {recursive: true})
writeFileSync('docs/index.html', read('web/page.html')
  .replace('/* style */', () => read('web/style.css'))
  .replace('/* script */', () => script))
