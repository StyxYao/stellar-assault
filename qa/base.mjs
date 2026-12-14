import puppeteer from 'puppeteer-core'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
export async function launch() {
  let b = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
    protocolTimeout: 120000,
  })
  let p = await b.newPage()
  p.on('pageerror', (e) => console.error('ERROR', e))
  p.on('console', (m) => {
    if (['error', 'warn'].includes(m.type())) console.log(m.text().slice(0, 190))
  })
  await p.setViewport({ width: 1440, height: 810 })
  return { b, p, go: (file) => p.goto(pathToFileURL(path.resolve(file)).href) }
}
if (process.argv.includes('classic')) {
  const { b, p, go } = await launch()
  try {
    await go('classic/dist/index.html')
    await new Promise((r) => setTimeout(r, 1800))
    console.log(await p.title())
    await p.screenshot({ path: 'qa/classic.jpg' })
  } finally {
    await b.close()
  }
}
