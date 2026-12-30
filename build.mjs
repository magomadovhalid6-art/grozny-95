import { build } from 'esbuild'
import { readFileSync as file, mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
const html = file('index.html', 'utf8'),
  js = (
    await build({
      entryPoints: ['src/main.js'],
      bundle: true,
      minify: true,
      loader: { '.glb': 'binary' },
      write: false,
      target: 'es2020',
      legalComments: 'none',
    })
  ).outputFiles[0].text
const css = file('src/style.css', 'utf8').replace(
  /font\(([^)]+)\)/g,
  (_, n) =>
    'url(data:font/woff2;base64,' +
    file('node_modules/@fontsource/' + n.split('/')[0] + '/files/' + n.split('/')[1] + '.woff2').toString(
      'base64',
    ) +
    ')',
)
mkdirSync('dist', { recursive: true })
writeFileSync(
  'dist/index.html',
  html.replace('/*CSS*/', () => css).replace('/*JS*/', () => js),
)
copyFileSync('src/map.json', 'dist/map.json')
const credits = [
  'Lada 2107 © Aslan (https://sketchfab.com/Aslan_), CC BY 4.0',
  'https://sketchfab.com/3d-models/lada-2107-55bd23c141284e758e4eacc01df14037',
  'https://creativecommons.org/licenses/by/4.0/',
  'Для игры сжаты текстуры и геометрия, настроены материалы, освещение, номера и анимация деталей.',
  '',
  'meshoptimizer decoder',
  file('node_modules/three/LICENSE', 'utf8').replace(
    /Copyright .*/,
    'Copyright (C) 2016-2024, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)',
  ),
  '',
  'Данные улиц, реки и застройки © OpenStreetMap contributors. Модифицированные для игры геоданные распространяются по ODbL 1.0.',
  'https://www.openstreetmap.org/copyright',
  'https://opendatacommons.org/licenses/odbl/1-0/',
  'https://overpass-api.de/',
  '',
  ...['three', '@fontsource/manrope', '@fontsource/russo-one'].map(
    (name) => name + '\n' + file('node_modules/' + name + '/LICENSE', 'utf8'),
  ),
].join('\n')
writeFileSync('dist/credits.txt', credits)
