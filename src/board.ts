import { useEffect, useState } from 'react'

export type Status = 'do' | 'doing' | 'done'
export type Task = {
  id: string
  title: string
  note?: string
  status: Status
  /** Когда дело в последний раз взяли в работу. */
  startedAt?: number
  /** Сколько миллисекунд накопилось в doing. */
  spent: number
}

export const ORDER: Status[] = ['do', 'doing', 'done']
const KEY = 'do-doing-done:v1'
const MIN = 60_000

const examples = (): Task[] => {
  const now = Date.now()
  const t = (title: string, status: Status, spentMin = 0, note?: string): Task => ({
    id: crypto.randomUUID(), title, status, note, spent: spentMin * MIN,
    startedAt: status === 'doing' ? now : undefined,
  })
  return [
    t('Записаться к стоматологу', 'do'),
    t('Выбрать подарок Ане', 'do', 0, 'День рождения в субботу. Она хотела керамику.'),
    t('Разобрать фотографии с поездки', 'do'),
    t('Собрать портфолио', 'doing', 95, 'Осталось описать два последних проекта.'),
    t('Оплатить интернет', 'done', 3),
    t('Починить велосипед', 'done', 140),
    t('Ответить на письма', 'done', 25),
    t('Прочитать договор', 'done', 50),
  ]
}

const load = (): Task[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data: unknown = JSON.parse(raw)
      if (Array.isArray(data)) return data.filter((x) => x && typeof x.id === 'string' && typeof x.title === 'string' && ORDER.includes(x.status))
    }
  } catch { /* хранилище недоступно или повреждено: начинаем с примеров */ }
  return examples()
}

export const elapsed = (t: Task, now: number) => t.spent + (t.startedAt ? Math.max(0, now - t.startedAt) : 0)

export const formatTime = (ms: number) => {
  const m = Math.floor(ms / MIN)
  if (m < 1) return 'меньше минуты'
  if (m < 60) return `${m} мин`
  const h = Math.floor(m / 60)
  if (h < 24) return m % 60 ? `${h} ч ${m % 60} мин` : `${h} ч`
  const d = Math.floor(h / 24)
  return h % 24 ? `${d} д ${h % 24} ч` : `${d} д`
}

/** Переносит дело в колонку на место index и ведёт учёт времени в doing. */
export const place = (tasks: Task[], id: string, status: Status, index: number): Task[] => {
  const task = tasks.find((t) => t.id === id)
  if (!task) return tasks
  const now = Date.now()
  let next = task
  if (task.status !== status) {
    next = { ...task, status, spent: elapsed(task, now), startedAt: status === 'doing' ? now : undefined }
  }
  const rest = tasks.filter((t) => t.id !== id)
  const column = rest.filter((t) => t.status === status)
  const before = column[index]
  const at = before ? rest.indexOf(before) : rest.length
  return [...rest.slice(0, at), next, ...rest.slice(at)]
}

export function useBoard() {
  const [tasks, setTasks] = useState(load)
  const [isSaved, setSaved] = useState(true)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); setSaved(true) } catch { setSaved(false) }
  }, [tasks])
  return { tasks, setTasks, isSaved }
}

export function useNow(ms = 20_000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(i) }, [ms])
  return now
}

export function useMedia(query: string) {
  const [match, setMatch] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query); const on = () => setMatch(m.matches)
    on(); m.addEventListener('change', on); return () => m.removeEventListener('change', on)
  }, [query])
  return match
}
