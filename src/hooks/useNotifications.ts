import { useState, useEffect, useCallback } from 'react'

export type NotificationPermission = 'default' | 'granted' | 'denied'

export function useNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const supported = 'Notification' in window

  useEffect(() => {
    if (supported) {
      setPermission(Notification.permission as NotificationPermission)
    }
  }, [supported])

  const requestPermission = useCallback(async () => {
    if (!supported) return false
    const result = await Notification.requestPermission()
    setPermission(result as NotificationPermission)
    return result === 'granted'
  }, [supported])

  // Lê Notification.permission diretamente (evita stale closure do state).
  // No iPhone (e no Android) `new Notification()` não funciona: é preciso
  // usar o service worker. Por isso tentamos ele primeiro.
  const notify = useCallback(
    async (title: string, options?: NotificationOptions) => {
      if (!supported || Notification.permission !== 'granted') return
      const opts: NotificationOptions = {
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        ...options,
      }
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration()
          if (reg) {
            await reg.showNotification(title, opts)
            return
          }
        }
        const n = new Notification(title, opts)
        setTimeout(() => n.close(), 6000)
      } catch (err) {
        console.warn('Falha ao exibir notificação', err)
      }
    },
    [supported],
  )

  return { permission, supported, requestPermission, notify }
}
