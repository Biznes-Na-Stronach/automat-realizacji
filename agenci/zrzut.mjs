// Zrzut ekranu podglądu HTML dla przeglądu projektu (używa Chrome z sesji Claude: zmienna CHROME_PATH).
// Użycie: node agenci/zrzut.mjs <plik.html> <wynik.png> [szerokość=1440]
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'

const [plik, wynik, szer = '1440'] = process.argv.slice(2)
if (!plik || !wynik) { console.error('Użycie: node agenci/zrzut.mjs <plik.html> <wynik.png> [szerokość]'); process.exit(1) }
const przegladarka = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--headless=new'],
})
const strona = await przegladarka.newPage({ viewport: { width: Number(szer), height: 900 }, deviceScaleFactor: 1 })
await strona.goto('file://' + resolve(plik), { waitUntil: 'load', timeout: 30000 }).catch(() => {})
await strona.waitForTimeout(1500)
await strona.screenshot({ path: wynik, fullPage: true })
await przegladarka.close()
console.log('zapisano', wynik)
