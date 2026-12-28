import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Task } from './board'

export function EditDialog({ task, onClose, onSave }: { task: Task; onClose: () => void; onSave: (title: string, note: string) => void }) {
  const [title, setTitle] = useState(task.title)
  const [note, setNote] = useState(task.note ?? '')
  const save = () => { if (title.trim()) onSave(title.trim(), note.trim()) }
  return (
    <Dialog isOpen onOpenChange={(open) => { if (!open) onClose() }} purpose="form" width={460} padding={6} aria-label="Изменить дело">
      <form className="edit" onSubmit={(e) => { e.preventDefault(); save() }}>
        <h2>Изменить дело</h2>
        <TextInput label="Что нужно сделать" value={title} onChange={setTitle} size="lg" />
        <TextArea label="Подробности" value={note} onChange={setNote} rows={3} />
        <div className="edit-actions">
          <Button label="Отмена" variant="ghost" size="lg" onClick={onClose} />
          <Button label="Сохранить" variant="primary" size="lg" type="submit" isDisabled={!title.trim()} />
        </div>
      </form>
    </Dialog>
  )
}
