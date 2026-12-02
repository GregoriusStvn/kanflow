import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { MAX_TAGS, type Column, type Priority, type Task } from '../types/kanban.ts';
import { Modal } from './Modal.tsx';

interface TaskModalProps {
  open: boolean;
  columns: Column[];
  initialTask: Task | null;
  defaultColumnId: string;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    columnId: string;
    title: string;
    description?: string;
    dueDate?: string;
    priority: Priority;
    tags: string[];
  }) => void;
}

const PRIORITIES: ReadonlyArray<{ value: Priority; label: string; symbol: string }> = [
  { value: 'low', label: 'Low', symbol: '▼' },
  { value: 'medium', label: 'Medium', symbol: '■' },
  { value: 'high', label: 'High', symbol: '▲' },
];

function isoToDateInputValue(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateInputValueToIso(value: string, existingIso?: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return undefined;
  if (existingIso && isoToDateInputValue(existingIso) === trimmed) {
    return existingIso;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const localDate = new Date(year, month, day, 23, 59, 0, 0);
  return Number.isNaN(localDate.getTime()) ? undefined : localDate.toISOString();
}

function TaskForm({
  columns,
  initialTask,
  defaultColumnId,
  onClose,
  onSave,
}: Omit<TaskModalProps, 'open'>) {
  const titleId = useId();
  const titleErrId = useId();
  const columnIdField = useId();
  const dueDateId = useId();
  const descId = useId();
  const tagInputId = useId();

  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [titleTouched, setTitleTouched] = useState(false);
  const [columnId, setColumnId] = useState(
    initialTask?.columnId ?? defaultColumnId ?? columns[0]?.id ?? '',
  );
  const [dueDateInput, setDueDateInput] = useState(() =>
    isoToDateInputValue(initialTask?.dueDate),
  );
  const [priority, setPriority] = useState<Priority>(
    initialTask?.priority ?? 'medium',
  );
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [tags, setTags] = useState<string[]>(initialTask?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');

  const titleError =
    titleTouched && title.trim().length === 0
      ? 'Enter a task title before saving.'
      : null;

  function addTagFromDraft(): void {
    const cleaned = tagDraft.replaceAll(',', '').trim();
    if (!cleaned || tags.length >= MAX_TAGS) {
      setTagDraft('');
      return;
    }
    const exists = tags.some((t) => t.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagDraft('');
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTagFromDraft();
    } else if (event.key === 'Backspace' && tagDraft === '' && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function handleRemoveTag(tagToRemove: string): void {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    setTitleTouched(true);

    if (title.trim().length === 0 || !columnId) {
      return;
    }

    const pendingTag = tagDraft.replaceAll(',', '').trim();
    const finalTags =
      pendingTag &&
      tags.length < MAX_TAGS &&
      !tags.some((t) => t.toLowerCase() === pendingTag.toLowerCase())
        ? [...tags, pendingTag]
        : tags;

    onSave({
      ...(initialTask ? { id: initialTask.id } : {}),
      columnId,
      title: title.trim(),
      description: description.trim() || undefined,
      dueDate: dateInputValueToIso(dueDateInput, initialTask?.dueDate),
      priority,
      tags: finalTags,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="modal-body">
        <div className="field-group">
          <label htmlFor={titleId} className="field-label">
            Title
            <span className="field-hint">Required</span>
          </label>
          <input
            id={titleId}
            type="text"
            className="field-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTitleTouched(true)}
            aria-invalid={titleError ? 'true' : undefined}
            aria-describedby={titleError ? titleErrId : undefined}
            placeholder="e.g. Fix keyboard drag focus return"
            maxLength={140}
            autoFocus
          />
          {titleError ? (
            <p id={titleErrId} className="field-error" role="alert">
              {titleError}
            </p>
          ) : null}
        </div>

        <div className="field-row">
          <div className="field-group">
            <label htmlFor={columnIdField} className="field-label">
              Column
            </label>
            <select
              id={columnIdField}
              className="field-select"
              value={columnId}
              onChange={(e) => setColumnId(e.target.value)}
            >
              {columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor={dueDateId} className="field-label">
              Due date
              <span className="field-hint">Optional</span>
            </label>
            <input
              id={dueDateId}
              type="date"
              className="field-input tabular-nums"
              value={dueDateInput}
              onChange={(e) => setDueDateInput(e.target.value)}
            />
          </div>
        </div>

        <fieldset className="field-group" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="field-label" style={{ marginBottom: 6 }}>
            Priority
          </legend>
          <div className="priority-radio-group">
            {PRIORITIES.map((opt) => (
              <div key={opt.value} className="priority-radio-option">
                <input
                  type="radio"
                  id={`${titleId}-prio-${opt.value}`}
                  name="task-priority"
                  value={opt.value}
                  checked={priority === opt.value}
                  onChange={() => setPriority(opt.value)}
                />
                <label
                  htmlFor={`${titleId}-prio-${opt.value}`}
                  className="priority-radio-label"
                >
                  <span aria-hidden="true">{opt.symbol}</span>
                  {opt.label}
                </label>
              </div>
            ))}
          </div>
        </fieldset>

        <div className="field-group">
          <label htmlFor={descId} className="field-label">
            Description
            <span className="field-hint">Optional</span>
          </label>
          <textarea
            id={descId}
            className="field-textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance notes or edge cases..."
            maxLength={500}
          />
        </div>

        <div className="field-group">
          <label htmlFor={tagInputId} className="field-label">
            Tags
            <span className="field-hint tabular-nums">
              {tags.length} / {MAX_TAGS}
            </span>
          </label>
          <div className="tag-input-row">
            <input
              id={tagInputId}
              type="text"
              className="field-input"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={handleTagKeyDown}
              disabled={tags.length >= MAX_TAGS}
              placeholder={
                tags.length >= MAX_TAGS
                  ? 'Maximum 3 tags reached'
                  : 'Type tag and press Enter'
              }
              maxLength={24}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addTagFromDraft}
              disabled={tags.length >= MAX_TAGS || tagDraft.trim().length === 0}
            >
              Add
            </button>
          </div>
          {tags.length > 0 ? (
            <div className="tag-chip-list">
              {tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  #{tag}
                  <button
                    type="button"
                    className="tag-chip-remove"
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {initialTask ? 'Save changes' : 'Create task'}
        </button>
      </div>
    </form>
  );
}

export function TaskModal({
  open,
  columns,
  initialTask,
  defaultColumnId,
  onClose,
  onSave,
}: TaskModalProps) {
  return (
    <Modal
      open={open}
      title={initialTask ? 'Edit task' : 'New task'}
      onClose={onClose}
    >
      <TaskForm
        columns={columns}
        initialTask={initialTask}
        defaultColumnId={defaultColumnId}
        onClose={onClose}
        onSave={onSave}
      />
    </Modal>
  );
}
