import { motion, useDragControls } from 'motion/react'
import type { PointerEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { elapsed, formatTime, ORDER, type Status, type Task } from './board'

const NEXT = { do: ['Начать', 'doing'], doing: ['Готово', 'done'] } as const
const RADIUS = { do: 16, doing: 28, done: 0 }

type Props = {
  task: Task
  now: number
  index: number
  count: number
  canDrag: boolean
  onMove: (id: string, status: Status, index: number) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onDrag: (id: string, x: number, y: number) => void
  onDrop: (id: string) => void
}

export function TaskCard({ task, now, index, count, canDrag, onMove, onEdit, onDelete, onDrag, onDrop }: Props) {
  const controls = useDragControls()
  const { id, status, title, note } = task
  const spent = elapsed(task, now)
  const isDone = status === 'done'

  const start = (e: PointerEvent) => {
    if (canDrag && e.button === 0 && !(e.target as Element).closest('button, [role="menu"], dialog')) controls.start(e)
  }

  const menu = (
    <DropdownMenu
      button={{ label: `Действия: ${title}`, icon: <Icon icon="moreHorizontal" />, isIconOnly: true, variant: 'ghost', size: 'md' }}
      alignment="end"
      menuWidth={200}
      items={[
        { label: 'Изменить', onClick: () => onEdit(task) },
        ...(!isDone && index > 0 ? [{ label: 'Поднять выше', onClick: () => onMove(id, status, index - 1) }] : []),
        ...(!isDone && index < count - 1 ? [{ label: 'Опустить ниже', onClick: () => onMove(id, status, index + 1) }] : []),
        ...ORDER.filter((s) => s !== status).map((s) => ({ label: `Перенести в ${s}`, onClick: () => onMove(id, s, 0) })),
        { type: 'divider' as const },
        { label: 'Удалить', variant: 'destructive' as const, onClick: () => onDelete(task) },
      ]}
    />
  )

  return (
    <motion.li
      layout
      layoutId={id}
      data-id={id}
      className={`task task-${status}`}
      animate={{ borderRadius: RADIUS[status] }}
      initial={false}
      style={isDone ? { minHeight: 52 + Math.min(76, Math.log2(1 + spent / 60_000) * 9) } : undefined}
      drag={canDrag}
      dragListener={false}
      dragControls={controls}
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{ scale: 1.02, zIndex: 10, cursor: 'grabbing' }}
      onPointerDown={start}
      onDrag={(_, i) => onDrag(id, i.point.x - scrollX, i.point.y - scrollY)}
      onDragEnd={() => onDrop(id)}
    >
      <motion.div layout="position" className="task-text">
        <h3>{title}</h3>
        {note && !isDone ? <p>{note}</p> : null}
        {status === 'doing' ? <p className="task-time">В работе {formatTime(spent)}</p> : null}
      </motion.div>
      {isDone && spent >= 60_000 ? <motion.span layout="position" className="task-spent">{formatTime(spent)}</motion.span> : null}
      <motion.div layout="position" className="task-actions">
        {status !== 'done' ? (
          <Button
            label={NEXT[status][0]}
            aria-label={`${NEXT[status][0]}: ${title}`}
            variant={status === 'doing' ? 'primary' : 'secondary'}
            size={status === 'doing' ? 'lg' : 'md'}
            onClick={() => onMove(id, NEXT[status][1], 0)}
          />
        ) : null}
        {menu}
      </motion.div>
    </motion.li>
  )
}
