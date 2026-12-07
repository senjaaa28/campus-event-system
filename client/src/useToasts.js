import { useCallback, useEffect, useRef, useState } from 'react'

const TOAST_DURATION_MS = 4500

// Antrean toast kecil di pojok layar. Toast hilang sendiri setelah beberapa detik.
export function useToasts() {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    (type, text) => {
      const id = nextId.current++
      setToasts((list) => [...list, { id, type, text }])
      timers.current.set(id, setTimeout(() => dismiss(id), TOAST_DURATION_MS))
    },
    [dismiss]
  )

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => clearTimeout(timer))
  }, [])

  return { toasts, show, dismiss }
}
