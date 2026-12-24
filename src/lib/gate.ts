import { api, ApiError } from "./api.ts"

type Gate = <T>(run: () => Promise<T>, first?: boolean) => Promise<T>

declare global {
  interface Window {
    __gate?: Gate
  }
}

const TRIES = 3
const RETRY_MS = 500
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * One window of history, asked for through the page's single queue.
 *
 * The hub builds four windows at once for everybody and answers a fifth with a
 * 503 rather than queue it, so the queueing is the page's to do. The queue is
 * index.html's, since its script asks for windows before this bundle has
 * loaded, and two queues side by side would add up to more than the hub takes.
 * `first` goes ahead of what is waiting: the chart a reader has opened, before
 * the strips of a list.
 *
 * Other visitors share the hub's four, so a refusal can still come. It is asked
 * for again after a wait that doubles and is part random, so pages refused
 * together do not return together, and its turn is given up meanwhile.
 */
export async function askWindow<T>(path: string, first = false): Promise<T> {
  // The inline script did not run, as under a proxy's own content policy.
  const gate: Gate = globalThis.window?.__gate ?? ((run) => run())
  for (let attempt = 1; ; attempt++) {
    try {
      return await gate(() => api<T>(path), first)
    } catch (e) {
      // An answer other than "busy" will be the same the next time.
      if (attempt === TRIES || (e instanceof ApiError && e.status !== 503)) throw e
      await pause(RETRY_MS * 2 ** (attempt - 1) * (1 + Math.random()))
    }
  }
}
