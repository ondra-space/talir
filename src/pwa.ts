import { registerSW } from 'virtual:pwa-register'

// iOS keeps Home Screen apps suspended instead of reloading them, so a new
// version would never show up. Check for an update whenever the app comes
// back to the foreground (and every hour while open). With registerType
// 'autoUpdate' the page reloads itself once the new version is installed.
const HOUR = 60 * 60 * 1000

registerSW({
  immediate: true,
  onRegisteredSW(swUrl, registration) {
    if (!registration) return

    const check = async () => {
      if (registration.installing || !navigator.onLine) return
      // Skip if the server is unreachable, so we do not break offline use.
      const resp = await fetch(swUrl, {
        cache: 'no-store',
        headers: { cache: 'no-store' },
      }).catch(() => null)
      if (resp?.status === 200) await registration.update()
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check()
    })
    setInterval(check, HOUR)
  },
})
