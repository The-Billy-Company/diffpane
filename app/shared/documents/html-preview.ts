// Copyright (c) 2026 The Billy Company
import { mediaType } from './media-types.ts'

export function isHtml(filename: string) {
  return /\.html?$/iu.test(filename)
}

const ASSET_TYPES: Readonly<Record<string, string>> = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  cjs: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  wasm: 'application/wasm',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  vtt: 'text/vtt',
}

// Only web assets may be requested by scripts running in a preview. HTML itself
// comes from the editor, never from an HTTP request for a workspace document.
export function htmlAssetType(filename: string) {
  if (filename.includes('\\') || filename.split('/').some(part => !part || part.startsWith('.'))) return null
  const dot = filename.lastIndexOf('.')
  if (dot < 0) return null
  const extension = filename.slice(dot + 1).toLowerCase()
  return Object.hasOwn(ASSET_TYPES, extension) ? (ASSET_TYPES[extension] ?? null) : mediaType(filename)
}

export function isHtmlPreviewUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.startsWith('http://127.0.0.1:')) return false
  try {
    const url = new URL(value)
    return (
      url.origin === `http://127.0.0.1:${url.port}` &&
      url.href === value &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      /^\/preview\/workspace-[1-9]\d*\/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}\/(?:[^/]+\/)*[^/]*\.html?$/iu.test(
        url.pathname,
      )
    )
  } catch {
    return false
  }
}
