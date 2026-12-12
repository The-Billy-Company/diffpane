// Copyright (c) 2026 The Billy Company
import { isRecord } from '../../../shared/bridge/validators/values.ts'

/** Track requests at the server. WebKit's Resource Timing misses nested CSS imports. */
export class PreviewAssets {
  private paths = new Set<string>()
  private notified = false

  beginPage() {
    this.paths.clear()
  }

  request(path: string) {
    // Remember misses, too. An agent can write the importing file first.
    if (path.length > 4096) return
    for (let entry = path; entry && this.paths.size < 4096; entry = entry.substring(0, entry.lastIndexOf('/'))) {
      if (this.paths.has(entry)) break
      this.paths.add(entry)
    }
  }

  changed(event: 'paths' | 'change', value: unknown) {
    // Native paths precede the corresponding snapshot. Polling and explicit
    // refresh can deliver a snapshot alone.
    const paths = event === 'paths' ? value : isRecord(value) ? value.changedPaths : null
    if (!Array.isArray(paths) || !paths.length) return false
    const matches =
      this.paths.size > 0 &&
      paths.some((path: unknown) => typeof path === 'string' && (path === '*' || this.paths.has(path)))
    if (event === 'paths') {
      this.notified ||= matches
      return matches
    }
    const duplicate = this.notified
    this.notified = false
    return matches && !duplicate
  }
}
