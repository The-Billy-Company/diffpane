// Copyright (c) 2026 The Billy Company
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import type { Page } from 'playwright'
import { openWorkspace } from './workspace-fixture.ts'

// Build the renderer, then run node app/tests/interface/desktop/html-preview.integration.ts
const root = fileURLToPath(new URL('../../../..', import.meta.url))
const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'diffpane-html-')))
const folder = path.join(directory, 'project')
const html = path.join(folder, 'pages', 'demo.html')
const form = path.join(folder, 'plain.HTM')
const css = path.join(folder, 'site style.css')
const nestedCss = path.join(folder, 'theme.css')
const dependency = path.join(folder, 'pages', 'scripts', 'message.js')
const origin = 'http://127.0.0.1:49152'
const active = '.html-preview iframe[title="HTML preview"]:not([aria-hidden])'

function writeHtml(number: number) {
  writeFileSync(
    html,
    `<!doctype html>
    <link rel="stylesheet" href="../site%20style.css">
    <script type="module" src="scripts/main.js"></script>
    <img src="/logo.svg" alt="Logo">
    <h1>Revision ${number}</h1>
    <p id="status"></p>
    <span id="changed">New style</span>`,
  )
}

// Replace the Rust file streamer only. The actual workspace service authorizes and resolves each request.
async function servePreview({ page, request }: Awaited<ReturnType<typeof openWorkspace>>) {
  const bootstrap = readFileSync(path.join(root, 'app/renderer/editor/html/frame.html'))
  function resolve(href: string) {
    const [, , label, token, ...parts] = new URL(href).pathname.split('/')
    return request('preview.resolve', label, token, parts.map(decodeURIComponent).join('/'))
  }
  await page.route(`${origin}/preview/**`, async route => {
    const file = await resolve(route.request().url())
    if (!file) return route.fulfill({ status: 403 })
    assert.ok(typeof file === 'object' && 'root' in file && 'path' in file && 'type' in file)
    assert.ok(typeof file.root === 'string' && typeof file.path === 'string' && typeof file.type === 'string')
    const entry = file.type === 'text/html'
    // Loading a frame takes longer than the interval between agent writes.
    if (file.path === 'site style.css') await delay(650)
    return route.fulfill({
      contentType: file.type,
      headers: {
        'access-control-allow-origin': 'null',
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        'x-content-type-options': 'nosniff',
        'content-security-policy': entry
          ? `sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' ${origin}; style-src 'unsafe-inline' ${origin}; img-src ${origin}; connect-src ${origin}`
          : "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
      body: entry ? bootstrap : readFileSync(path.join(file.root, file.path)),
    })
  })
  return resolve
}

async function checkPreview(page: Page) {
  const navigator = page.locator('#navigator')
  await page.locator('#workspace-opening').waitFor({ state: 'hidden' })
  const pages = navigator.locator('[data-path="pages"]')
  if ((await pages.getAttribute('aria-expanded')) === 'false') await pages.click()
  await navigator.locator('[data-path="pages/demo.html"]').click()
  const frame = page.frameLocator(active)
  const heading = frame.locator('h1')
  const loaded = (text: string) => frame.getByText(text, { exact: true }).waitFor({ state: 'visible' })
  const position = () => heading.evaluate(() => globalThis.scrollY)
  // Use actual input. scrollTo bypasses WebKit's hit testing of the staged iframe.
  async function wheel(delta: number, expected: number) {
    const preview = await page.locator(active).elementHandle()
    const bounds = await preview.boundingBox()
    const content = await preview.contentFrame()
    assert.ok(bounds && content)
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page.mouse.wheel(0, delta)
    await content.waitForFunction(y => globalThis.scrollY === y, expected, { timeout: 2500 })
  }
  await loaded('Revision 0')
  await loaded('Module A + JSON')
  assert.deepEqual(
    await heading.evaluate(node => [
      globalThis.origin,
      '__TAURI_INTERNALS__' in globalThis,
      globalThis.getComputedStyle(node).color,
    ]),
    ['null', false, 'rgb(12, 34, 56)'],
  )
  assert.equal(await frame.getByAltText('Logo').evaluate(node => node.getBoundingClientRect().width), 31)
  assert.equal(await frame.locator('#changed').isVisible(), false)
  await wheel(420, 420)

  // Check every paint through an edit burst and two dependent file changes.
  const monitor = await page.evaluateHandle(selector => {
    let gaps = 0
    let handle = 0
    function check() {
      const visible = globalThis.document.querySelectorAll(selector)
      const node = visible[0]
      if (visible.length !== 1 || !node?.getClientRects().length || globalThis.getComputedStyle(node).opacity === '0') {
        gaps++
      }
      handle = globalThis.requestAnimationFrame(check)
    }
    check()
    return () => {
      globalThis.cancelAnimationFrame(handle)
      return gaps
    }
  }, active)
  const revisions = 60
  await Promise.all(
    Array.from({ length: revisions }, async (_, i) => {
      await delay(40 * (i + 1))
      writeHtml(i + 1)
    }),
  )
  assert.notEqual(
    await heading.textContent(),
    'Revision 0',
    'Slow imports must not starve updates during ongoing edits',
  )
  await loaded(`Revision ${revisions}`)
  await loaded('Module A + JSON')
  assert.equal(await position(), 420, 'HTML edits keep the scroll position')

  // Scroll the current page while the replacement is waiting for its stylesheet.
  const refreshing = page.waitForRequest('**/site%20style.css')
  writeFileSync(nestedCss, '#changed { display: block }')
  await refreshing
  await wheel(120, 540)
  await loaded('New style')
  assert.equal(await position(), 540, 'Stylesheet updates keep the latest scroll position')
  writeFileSync(dependency, "export const message = 'Module B'")
  await loaded('Module B + JSON')
  assert.equal(await position(), 540, 'Nested module updates keep the scroll position')
  assert.equal(await monitor.evaluate(stop => stop()), 0, 'The preview stays visible while edits load')
  await monitor.dispose()
  await wheel(-300, 240)

  const current = await heading.elementHandle()
  writeFileSync(path.join(folder, 'unrelated.txt'), 'Changed elsewhere')
  await navigator.locator('[data-path="unrelated.txt"]').waitFor()
  await delay(250)
  assert.ok(await current.evaluate(node => node.isConnected), 'Unrelated edits leave the rendered page alone')

  const card = page.locator('.file-card')
  await card.getByRole('button', { name: 'Source', exact: true }).click()
  await card.locator('.monaco-editor').waitFor()
  assert.equal(await card.locator('iframe').count(), 0)
  await card.getByRole('button', { name: 'Preview', exact: true }).click()
  await loaded(`Revision ${revisions}`)
  await loaded('Module B + JSON')
  await wheel(120, 360)
  const previewUrl = await page.locator(active).getAttribute('src')
  assert.ok(previewUrl)
  await navigator.locator('[data-path="unrelated.txt"]').click()
  await card.locator('.monaco-editor').waitFor()
  assert.equal(await card.locator('iframe').count(), 0)

  await navigator.locator('[data-path="plain.HTM"]').click()
  await loaded('Before')
  const input = frame.locator('input')
  await input.fill('In progress')
  const field = await input.elementHandle()
  writeFileSync(form, '')
  await delay(90)
  writeFileSync(form, '<h1 style="color: green">After</h1><input>')
  await loaded('After')
  assert.ok(
    await field.evaluate(node => node.isConnected && node.ownerDocument.activeElement === node),
    'Scriptless text edits preserve the original focused input',
  )
  assert.equal(await input.inputValue(), 'In progress')
  assert.equal(await heading.evaluate(node => globalThis.getComputedStyle(node).color), 'rgb(0, 128, 0)')
  writeFileSync(form, '<div id="demo">Structural edit</div>')
  await loaded('Structural edit')
  await navigator.locator('[data-path="notes.md"]').click()
  await card.getByRole('heading', { name: /Reading notes/u }).waitFor()
  await card.getByRole('button', { name: 'Source', exact: true }).click()
  await card.locator('.monaco-editor').waitFor()
  return previewUrl
}

try {
  mkdirSync(path.dirname(dependency), { recursive: true })
  writeHtml(0)
  writeFileSync(form, '<h1>Before</h1><input>')
  writeFileSync(path.join(folder, 'notes.md'), '# Reading notes')
  writeFileSync(path.join(folder, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="31" height="20" />')
  writeFileSync(css, '@import "./theme.css"; body { min-height: 3000px } h1 { color: rgb(12,34,56) }')
  writeFileSync(nestedCss, '#changed { display: none }')
  writeFileSync(dependency, "export const message = 'Module A'")
  writeFileSync(path.join(folder, 'pages', 'data.json'), '{"name":"JSON"}')
  writeFileSync(
    path.join(folder, 'pages', 'scripts', 'main.js'),
    `
    import { message } from './message.js'
    const response = await fetch('./data.json')
    document.querySelector('#status').textContent = message + ' + ' + (await response.json()).name
  `,
  )
  const errors: string[] = []
  const workspace = await openWorkspace(
    root,
    path.join(directory, 'profile'),
    folder,
    error => errors.push(error.message),
    origin,
  )
  try {
    const resolve = await servePreview(workspace)
    const previous = await checkPreview(workspace.page)
    assert.equal(await resolve(previous), null, 'Leaving the preview revokes access to its URL')
    assert.deepEqual(errors, [], 'No unhandled renderer exceptions')
    console.info('HTML preview integration passed.')
  } finally {
    await workspace.close()
  }
} finally {
  rmSync(directory, { recursive: true, force: true, maxRetries: 3 })
}
