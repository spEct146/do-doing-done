import { LayoutGroup, MotionConfig } from 'motion/react'
import { Fragment, useEffect, useRef, useState } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { LayerProvider } from '@astryxdesign/core/Layer'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Theme } from '@astryxdesign/core/theme'
import { useToast } from '@astryxdesign/core/Toast'
import { ORDER, place, useBoard, useMedia, useNow, type Status, type Task } from './board'
import { EditDialog } from './EditDialog'
import { TaskCard } from './TaskCard'
import { boardTheme } from './theme'

type Mode = 'system' | 'light' | 'dark'
const MODES: [Mode, string][] = [['system', 'Тема как в системе'], ['light', 'Светлая тема'], ['dark', 'Тёмная тема']]
const FOCUS_LIMIT = 3
const EMPTY: Record<Status, string> = {
  do: 'Список пуст. Добавьте первое дело.',
  doing: 'Возьмите одно дело из do и нажмите «Начать».',
  done: 'Здесь будут копиться готовые дела.',
}

// Тему может задать и страница, внутри которой открыта доска: её выбор — «как в системе».
const hostTheme = document.documentElement.dataset.theme
const hostMode: Mode = hostTheme === 'light' || hostTheme === 'dark' ? hostTheme : 'system'

const readMode = (): Mode => {
  try { const m = localStorage.getItem('do-doing-done:mode'); if (m === 'light' || m === 'dark') return m } catch { /* нет доступа */ }
  return 'system'
}

export default function App() {
  const [mode, setMode] = useState<Mode>(readMode)
  useEffect(() => {
    const root = document.documentElement
    const next = mode === 'system' ? hostMode : mode
    if (next === 'system') delete root.dataset.theme
    else root.dataset.theme = next
    try { localStorage.setItem('do-doing-done:mode', mode) } catch { /* нет доступа */ }
  }, [mode])
  return (
    <Theme theme={boardTheme} mode={mode === 'system' ? hostMode : mode}>
      <LayerProvider>
        <MotionConfig reducedMotion="user" transition={{ type: 'spring', duration: 0.45, bounce: 0 }}>
          <Board mode={mode} onMode={setMode} />
        </MotionConfig>
      </LayerProvider>
    </Theme>
  )
}

function Board({ mode, onMode }: { mode: Mode; onMode: (m: Mode) => void }) {
  const { tasks, setTasks, isSaved } = useBoard()
  const now = useNow()
  const toast = useToast()
  const isNarrow = useMedia('(max-width: 860px)')
  const hasMouse = useMedia('(pointer: fine)')
  const [tab, setTab] = useState<Status>('do')
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<Task | null>(null)
  const [isClearing, setClearing] = useState(false)
  const [message, setMessage] = useState('')
  const [drag, setDrag] = useState<{ id: string; status: Status; index: number } | null>(null)
  const columns = useRef<Partial<Record<Status, HTMLElement | null>>>({})
  const focusId = useRef<string | null>(null)

  const of = (s: Status) => tasks.filter((t) => t.status === s)

  // После переноса кнопка исчезает вместе со старой карточкой: возвращаем фокус на дело.
  useEffect(() => {
    if (!focusId.current) return
    document.querySelector<HTMLElement>(`[data-id="${focusId.current}"] button`)?.focus({ preventScroll: true })
    focusId.current = null
  }, [tasks])

  const move = (id: string, status: Status, index: number) => {
    const task = tasks.find((t) => t.id === id)
    if (!task) return
    focusId.current = id
    setTasks(place(tasks, id, status, index))
    setMessage(task.status === status ? `«${task.title}»: место ${index + 1}` : `«${task.title}» теперь в ${status}`)
  }

  const add = () => {
    const title = draft.trim()
    if (!title) return
    setTasks([{ id: crypto.randomUUID(), title, status: 'do', spent: 0 }, ...tasks])
    setDraft('')
    setMessage(`Добавлено: ${title}`)
  }

  const remove = (task: Task) => {
    const at = tasks.indexOf(task)
    setTasks(tasks.filter((t) => t.id !== task.id))
    const hide = toast({
      body: `Удалено: ${task.title}`, uniqueID: 'removed',
      endContent: <Button label="Вернуть" variant="ghost" size="sm" onClick={() => {
        setTasks((list) => (list.some((t) => t.id === task.id) ? list : [...list.slice(0, at), task, ...list.slice(at)])); hide()
      }} />,
    })
  }

  const onDrag = (id: string, x: number, y: number) => {
    const status = ORDER.find((s) => { const r = columns.current[s]?.getBoundingClientRect(); return r && x >= r.left && x < r.right })
    if (!status) return setDrag(null)
    let index = 0
    if (status !== 'done') {
      const cards = [...columns.current[status]!.querySelectorAll<HTMLElement>('[data-id]')].filter((c) => c.dataset.id !== id)
      index = cards.filter((c) => { const r = c.getBoundingClientRect(); return y > r.top + r.height / 2 }).length
    }
    setDrag((d) => (d?.id === id && d.status === status && d.index === index ? d : { id, status, index }))
  }

  const onDrop = (id: string) => {
    const from = tasks.find((t) => t.id === id)
    if (drag && from && !(from.status === 'done' && drag.status === 'done')) move(id, drag.status, drag.index)
    setDrag(null)
  }

  const boardMenu = (
    <DropdownMenu
      button={{ label: 'Настройки доски', icon: <Icon icon="moreHorizontal" />, isIconOnly: true, variant: 'ghost', size: 'lg' }}
      alignment="end"
      menuWidth={230}
      items={[
        ...MODES.filter(([m]) => m !== mode).map(([m, label]) => ({ label, onClick: () => onMode(m) })),
        { type: 'divider' as const },
        { label: 'Удалить все дела', variant: 'destructive' as const, isDisabled: !tasks.length, onClick: () => setClearing(true) },
      ]}
    />
  )

  const column = (status: Status) => {
    const list = of(status)
    const target = drag?.status === status ? drag : null
    const others = target ? list.filter((t) => t.id !== target.id) : list
    const beforeId = target ? others[target.index]?.id : undefined
    const line = <li className="drop-line" aria-hidden="true" />
    return (
      <section
        key={status}
        ref={(el) => { columns.current[status] = el }}
        className={`column column-${status}`}
        data-source={drag && list.some((t) => t.id === drag.id) ? '' : undefined}
        aria-label={`${status}: ${list.length}`}
      >
        {isNarrow ? null : (
          <header>
            <h2 lang="en">{status}</h2>
            {status === 'done' ? boardMenu : null}
          </header>
        )}
        {status === 'do' ? (
          <form className="add" onSubmit={(e) => { e.preventDefault(); add() }}>
            <TextInput label="Новое дело" isLabelHidden placeholder="Что нужно сделать?" value={draft} onChange={setDraft} size="lg" />
            <Button label="Добавить" variant="primary" size="lg" type="submit" />
          </form>
        ) : null}
        {status === 'doing' && list.length > FOCUS_LIMIT ? (
          <p className="hint">Одновременно в работе {list.length}. Закончите что-нибудь, прежде чем брать новое.</p>
        ) : null}
        {!list.length && !target ? <p className="empty">{EMPTY[status]}</p> : null}
        <ul className="list">
          {list.map((task, index) => (
            <Fragment key={task.id}>
              {target && beforeId === task.id ? line : null}
              <TaskCard
                task={task} now={now} index={index} count={list.length} canDrag={hasMouse && !isNarrow}
                onMove={move} onEdit={setEditing} onDelete={remove} onDrag={onDrag} onDrop={onDrop}
              />
            </Fragment>
          ))}
          {target && !beforeId ? line : null}
        </ul>
        {status === 'done' && list.length ? <p className="legend">Чем толще слой, тем дольше шла работа</p> : null}
      </section>
    )
  }

  return (
    <main className="board">
      <h1 className="sr-only">Доска дел</h1>
      <p className="sr-only" aria-live="polite">{message}</p>
      {isSaved ? null : <p className="warning" role="alert">Браузер не даёт сохранить доску. После закрытия вкладки изменения пропадут.</p>}
      {isNarrow ? (
        <nav className="tabs">
          <SegmentedControl label="Колонка" value={tab} onChange={(v) => setTab(v as Status)} layout="fill" size="lg">
            {ORDER.map((s) => <SegmentedControlItem key={s} value={s} label={`${s} ${of(s).length}`} />)}
          </SegmentedControl>
          {boardMenu}
        </nav>
      ) : null}
      <LayoutGroup>
        <div className="columns">{(isNarrow ? [tab] : ORDER).map(column)}</div>
      </LayoutGroup>
      {editing ? (
        <EditDialog key={editing.id} task={editing} onClose={() => setEditing(null)} onSave={(title, note) => {
          setTasks(tasks.map((t) => (t.id === editing.id ? { ...t, title, note: note || undefined } : t))); setEditing(null)
        }} />
      ) : null}
      <AlertDialog
        isOpen={isClearing} onOpenChange={setClearing}
        title="Удалить все дела?" description="Доска станет пустой. Вернуть дела не получится."
        actionLabel="Удалить все дела" cancelLabel="Отмена"
        onAction={() => { setTasks([]); setClearing(false) }}
      />
    </main>
  )
}
