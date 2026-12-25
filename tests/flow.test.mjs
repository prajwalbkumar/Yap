import { test, after } from "node:test"
import assert from "node:assert/strict"
import puppeteer from "puppeteer-core"
const browser = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
})
after(() => browser.close())
const root = process.env.YAP_URL || "http://127.0.0.1:4173/"
async function go(page, selector) {
  await Promise.all([page.waitForNavigation(), page.click(selector)])
}
test("intro to writing to note and back", async () => {
  const page = await browser.newPage()
  await page.goto(root)
  await page.focus("[aria-controls=writing]")
  await page.keyboard.press("Enter")
  assert.ok(await page.$eval("#writing", (el) => !el.hidden))
  await go(page, "#writing a")
  assert.ok(await page.$("article h1"))
  await go(page, ".back")
  assert.ok(await page.$eval("#writing", (el) => !el.hidden))
  await page.close()
})
