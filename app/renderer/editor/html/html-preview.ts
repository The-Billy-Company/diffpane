// Copyright (c) 2026 The Billy Company
import { isRecord } from '../../../shared/bridge/validators/values.ts'
import './html-preview.css'

interface PreviewOptions {
  url: string
  position: { x: number; y: number; anchor?: string }
  onChange: (callback: (url: string) => void) => () => void
  onOutline: () => void
  onFailure: (error: Error, hasPage: boolean) => void
  close: () => void
}

interface Frame {
  element: HTMLIFrameElement
  port?: MessagePort
  canPatch?: boolean
}

function remove(frame: Frame | undefined) {
  frame?.port?.close()
  frame?.element.remove()
}

/** Render at the final viewport size and swap only after layout and scroll restoration. */
export function showHtmlPreview(host: HTMLElement, text: string, options: PreviewOptions) {
  const root = document.createElement('div')
  root.className = 'html-preview'
  host.replaceChildren(root)
  const { position } = options
  let current: Frame | undefined
  let pending: Frame | undefined
  let headings: { title: string; level: number }[] = []
  let refresh: number | undefined
  let timeout: number | undefined
  let dirty = false
  let assetsChanged = false
  let disposed = false

  function stage() {
    const element = document.createElement('iframe')
    element.title = 'HTML preview'
    element.sandbox.add('allow-scripts')
    element.referrerPolicy = 'no-referrer'
    // WebKit can miss wheel input after an inert iframe becomes interactive.
    // Stage behind the current page and keep the new frame out of the tab order.
    element.setAttribute('aria-hidden', 'true')
    element.tabIndex = -1
    element.src = options.url
    pending = { element }
    root.append(element)
    timeout = window.setTimeout(() => {
      remove(pending)
      pending = undefined
      timeout = undefined
      options.onFailure(new Error('The HTML preview did not start.'), Boolean(current))
    }, 5000)
  }

  function render() {
    refresh = undefined
    dirty = false
    if (!assetsChanged && current?.canPatch && current.port) {
      current.port.postMessage({ patch: text }, [])
      timeout = window.setTimeout(stage, 300)
      return
    }
    assetsChanged = false
    stage()
  }

  // Keep one render in flight. Continuous edits must not keep cancelling a
  // slow stylesheet. As soon as the page paints, catch up to the newest edit.
  function schedule() {
    dirty = true
    if (timeout !== undefined) return
    refresh ??= window.setTimeout(render, text.trim() ? 50 : 300)
  }

  function receive(frame: Frame, data: unknown) {
    if ((frame !== current && frame !== pending) || !isRecord(data)) return
    if (frame === current && data.reload === true && !pending) {
      clearTimeout(timeout)
      stage()
      return
    }

    const ready = frame === pending && data.ready === true
    if (ready) {
      remove(current)
      current = frame
      pending = undefined
      frame.canPatch = data.canPatch === true
      frame.element.removeAttribute('aria-hidden')
      frame.element.removeAttribute('tabindex')
    }
    if (ready || (frame === current && !pending && data.patched === true)) {
      clearTimeout(timeout)
      timeout = undefined
      headings = []
      if (Array.isArray(data.headings)) {
        for (const item of data.headings.slice(0, 500)) {
          if (
            isRecord(item) &&
            typeof item.title === 'string' &&
            typeof item.level === 'number' &&
            item.level >= 1 &&
            item.level <= 6
          )
            headings.push({ title: item.title.slice(0, 256), level: item.level })
        }
      }
      options.onOutline()
      if (dirty) schedule()
    }
    if (frame === current && typeof data.x === 'number' && typeof data.y === 'number') {
      position.x = data.x
      position.y = data.y
      position.anchor = undefined
      // The reader may keep scrolling while the replacement loads.
      pending?.port?.postMessage({ position })
    }
  }

  function connect(event: MessageEvent<unknown>) {
    const frame = pending
    const port = event.ports[0]
    if (
      !frame ||
      frame.port ||
      event.source !== frame.element.contentWindow ||
      event.origin !== 'null' ||
      event.data !== 'diffpane-html' ||
      !port
    )
      return
    frame.port = port
    port.addEventListener('message', ({ data }: MessageEvent<unknown>) => receive(frame, data))
    port.start()
    // The bootstrap hasn't read any resources yet. All intervening changes
    // are already covered by sending it the latest document.
    dirty = assetsChanged = false
    port.postMessage({ source: text, position })
  }

  const unsubscribe = options.onChange(url => {
    if (url !== options.url) return
    assetsChanged = true
    schedule()
  })
  window.addEventListener('message', connect)
  stage()
  return {
    update(source: string, retry: boolean) {
      if (retry) assetsChanged = true
      else if (source === text) return
      // Give agents that truncate before writing a chance to finish.
      if (!text.trim() || !source.trim()) {
        clearTimeout(refresh)
        refresh = undefined
      }
      text = source
      schedule()
    },
    scrollToAnchor(anchor: string) {
      position.anchor = anchor
      current?.port?.postMessage({ position })
      pending?.port?.postMessage({ position })
    },
    outline() {
      return headings.map(({ title, level }, heading) => ({
        title,
        level,
        reveal: () => current?.port?.postMessage({ heading }),
      }))
    },
    dispose() {
      if (disposed) return
      disposed = true
      unsubscribe()
      window.removeEventListener('message', connect)
      clearTimeout(timeout)
      clearTimeout(refresh)
      remove(current)
      remove(pending)
      root.remove()
      options.close()
    },
  }
}
