// Copyright (c) 2026 The Billy Company
import assert from 'node:assert/strict'
import { test, vi } from 'vite-plus/test'
import { PreviewAssets } from '../../../backend/runtime/window/preview-assets.ts'
import { createWorkspaceBridge } from '../../../shared/bridge/workspace-bridge.ts'
import { htmlAssetType, isHtml, isHtmlPreviewUrl } from '../../../shared/documents/html-preview.ts'

test('HTML documents and embeddable assets have separate case-insensitive type checks', () => {
  assert.ok(isHtml('docs/index.HTML'))
  assert.ok(isHtml('docs/index.htm'))
  assert.ok(!isHtml('docs/index.html.js'))
  assert.equal(htmlAssetType('app.JS'), 'text/javascript')
  assert.equal(htmlAssetType('lib/module.mjs'), 'text/javascript')
  assert.equal(htmlAssetType('style.css'), 'text/css')
  assert.equal(htmlAssetType('data/labels.json'), 'application/json')
  assert.equal(htmlAssetType('layout.wasm'), 'application/wasm')
  assert.equal(htmlAssetType('fonts/Title.woff2'), 'font/woff2')
  assert.equal(htmlAssetType('video.mp4'), 'video/mp4')
  assert.equal(htmlAssetType('image.svg'), 'image/svg+xml')
  for (const path of ['page.html', '.config.json', '.git/logo.png', '/a.js', '../a.js', 'notes.md', 'a.constructor'])
    assert.equal(htmlAssetType(path), null, path)
})

test('the bridge accepts only scoped loopback HTML preview URLs and closes the exact preview', async () => {
  const url = 'http://127.0.0.1:41000/preview/workspace-1/53ae5355-431c-46b8-8306-8ced6501ff09/site/a%20%23.htm'
  for (const invalid of [
    url.replace('127.0.0.1', 'example.org'),
    url.replace('41000', '41000@example.org'),
    url.replace('preview', 'media'),
    url.replace('workspace-1', 'terminal-1'),
    url.replace('53ae5355', 'bad'),
    url.replace('site', '..'),
    url.replace('.htm', '.js'),
    `${url}?test`,
    `${url}#title`,
  ])
    assert.equal(isHtmlPreviewUrl(invalid), false, invalid)

  const invoke = vi.fn<(channel: string, ...args: unknown[]) => Promise<unknown>>()
  const bridge = createWorkspaceBridge({ platform: process.platform, invoke, send() {}, listen: () => () => {} })
  invoke.mockResolvedValueOnce({ ok: true, value: url }).mockResolvedValueOnce({ ok: true })
  const preview = await bridge.htmlPreview('site/a #.htm')
  assert.equal(preview, url)
  await bridge.closeHtmlPreview(preview)
  assert.deepEqual(invoke.mock.calls, [
    ['html-preview', 'site/a #.htm'],
    ['close-html-preview', url],
  ])
})

test('preview assets follow live and polled changes, with a fresh set of imports on each page', () => {
  const assets = new PreviewAssets()
  assert.equal(assets.changed('paths', ['*']), false)
  assets.request('styles/nested/fonts.css')
  assets.request('module.js')
  assert.equal(assets.changed('paths', ['styles/unrelated.css']), false)
  assert.equal(assets.changed('paths', ['styles/nested/fonts.css']), true)
  assert.equal(assets.changed('change', { changedPaths: ['styles/nested/fonts.css'] }), false)
  assert.equal(assets.changed('change', { changedPaths: ['styles'] }), true)
  assert.equal(assets.changed('change', { changedPaths: ['module.js'] }), true)
  assert.equal(assets.changed('change', { changedPaths: ['*'] }), true)
  assets.beginPage()
  assets.request('new.js')
  assert.equal(assets.changed('paths', ['styles', 'module.js']), false)
  assert.equal(assets.changed('paths', ['new.js']), true)
})
