import { Calendar } from 'lucide-react';
import type { Column, Priority, Task } from '../types/kanban.ts';
import { Modal } from './Modal.tsx';

interface TaskDetailModalProps {
  task: Task | null;
  columns: Column[];
  onClose: () => void;
  onChangeColumn: (taskId: string, targetColumnId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

const PRIORITY_META: Record<
  Priority,
  { label: string; symbol: string; className: string }
> = {
  high: { label: 'High', symbol: '▲', className: 'priority-badge--high' },
  medium: { label: 'Med', symbol: '■', className: 'priority-badge--medium' },
  low: { label: 'Low', symbol: '▼', className: 'priority-badge--low' },
};

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getDueDisplay(dueDateIso?: string): {
  statusLabel: string;
  formattedDate: string;
  modifierClass: string;
} | null {
  if (!dueDateIso) return null;
  const dueDate = new Date(dueDateIso);
  const dueMs = dueDate.getTime();
  if (Number.isNaN(dueMs)) return null;

  const formattedDate = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(dueDate);
  const diffMs = dueMs - Date.now();

  if (diffMs < 0) {
    return {
      statusLabel: 'Overdue',
      formattedDate,
      modifierClass: 'task-detail-due--overdue',
    };
  }
  if (diffMs <= FORTY_EIGHT_HOURS_MS) {
    return {
      statusLabel: 'Due soon',
      formattedDate,
      modifierClass: 'task-detail-due--soon',
    };
  }
  return {
    statusLabel: 'Due',
    formattedDate,
    modifierClass: '',
  };
}

export function TaskDetailModal({
  task,
  columns,
  onClose,
  onChangeColumn,
  onEdit,
  onDelete,
}: TaskDetailModalProps) {
  const prio = task ? PRIORITY_META[task.priority] : null;
  const dueDisplay = task ? getDueDisplay(task.dueDate) : null;

  return (
    <Modal
      open={task !== null}
      title={task?.title ?? 'Task details'}
      onClose={onClose}
    >
      {task && prio ? (
        <>
          <div className="modal-body">
            <div className="task-detail-meta">
              <span className={`priority-badge ${prio.className}`}>
                <span aria-hidden="true">{prio.symbol}</span>
                {prio.label}
              </span>
              {columns.length > 0 ? (
                <select
                  className="task-detail-stage-select"
                  aria-label="Column stage"
                  value={task.columnId}
                  onChange={(e) => onChangeColumn(task.id, e.target.value)}
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              ) : null}
              {task.source === 'lms' ? (
                <span className="task-detail-source">LMS</span>
              ) : null}
            </div>

            {dueDisplay ? (
              <div className={`task-detail-due ${dueDisplay.modifierClass}`.trim()}>
                <Calendar size={14} aria-hidden="true" />
                <span className="task-detail-due-status">
                  {dueDisplay.statusLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="task-detail-due-date tabular-nums">
                  {dueDisplay.formattedDate}
                </span>
              </div>
            ) : null}

            <section className="task-detail-section">
              <h2 className="task-detail-section-label">Description</h2>
              {task.description ? (
                <p className="task-detail-description">{task.description}</p>
              ) : (
                <p className="task-detail-empty">No description added yet.</p>
              )}
            </section>

            {task.tags.length > 0 ? (
              <div className="task-tags" aria-label="Tags">
                {task.tags.map((tag) => (
                  <span key={tag} className="task-tag">
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            <p className="task-detail-timestamps tabular-nums">
              Created {formatDateTime(task.createdAt)} · Updated{' '}
              {formatDateTime(task.updatedAt)}
            </p>
          </div>

          <div className="modal-footer task-detail-footer">
            <button
              type="button"
              className="btn btn-danger task-detail-delete-btn"
              onClick={() => {
                onDelete(task.id);
                onClose();
              }}
            >
              Delete
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onEdit(task)}
            >
              Edit task
            </button>
          </div>
        </>
      ) : null}
    </Modal>
  );
}
