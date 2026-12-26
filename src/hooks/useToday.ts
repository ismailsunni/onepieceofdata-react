import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** The visitor's calendar date as "YYYY-MM-DD" */
const localToday = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}

/** Today's date, or null while prerendering and hydrating */
export const useToday = () =>
  useSyncExternalStore(subscribe, localToday, () => null)
