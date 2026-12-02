import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlignLeft, Calendar, GripVertical, Pencil, Trash2 } from 'lucide-react';
import type { Priority, Task } from '../types/kanban.ts';

interface TaskCardProps {
  task: Task;
  isOverlay?: boolean;
  onSelect?: (task: Task) => void;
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

function formatDueBadge(dueDateIso?: string): {
  text: string;
  fullText: string;
  modifierClass: string;
} | null {
  if (!dueDateIso) return null;
  const dueDate = new Date(dueDateIso);
  const dueMs = dueDate.getTime();
  if (Number.isNaN(dueMs)) return null;

  const now = new Date();
  const diffMs = dueMs - now.getTime();
  const shortDate = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    ...(dueDate.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  }).format(dueDate);
  const fullText = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(dueDate);

  if (diffMs < 0) {
    return {
      text: `Overdue · ${shortDate}`,
      fullText: `Overdue (${fullText})`,
      modifierClass: 'task-due-badge--overdue',
    };
  }
  if (diffMs <= FORTY_EIGHT_HOURS_MS) {
    return {
      text: `Due ${shortDate}`,
      fullText: `Due within 48 hours (${fullText})`,
      modifierClass: 'task-due-badge--soon',
    };
  }
  return {
    text: `Due ${shortDate}`,
    fullText: `Due ${fullText}`,
    modifierClass: '',
  };
}

function TaskCardInner({
  task,
  isOverlay,
  isDragging,
  onSelect,
  onEdit,
  onDelete,
  dragHandleProps,
}: {
  task: Task;
  isOverlay?: boolean;
  isDragging?: boolean;
  onSelect?: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  dragHandleProps?: Record<string, unknown>;
}) {
  const prio = PRIORITY_META[task.priority];
  const dueBadge = formatDueBadge(task.dueDate);

  const cardBody = (
    <>
      <h3 className="task-title">{task.title}</h3>

      {!isOverlay && task.description ? (
        <div className="task-desc-reveal">
          <div className="task-desc-reveal-inner">
            <p className="task-description">{task.description}</p>
          </div>
        </div>
      ) : null}

      {dueBadge ? (
        <div className="task-due-row">
          <span
            className={`task-due-badge ${dueBadge.modifierClass}`.trim()}
            title={dueBadge.fullText}
            aria-label={dueBadge.fullText}
          >
            <Calendar size={12} aria-hidden="true" />
            <span>{dueBadge.text}</span>
          </span>
        </div>
      ) : null}

      {task.tags.length > 0 ? (
        <div className="task-tags" aria-label="Tags">
          {task.tags.map((tag) => (
            <span key={tag} className="task-tag">
              #{tag}
            </span>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <article
      className={[
        'task-card',
        isDragging ? 'task-card--dragging' : '',
        isOverlay ? 'task-card--overlay' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="task-card-top">
        <div className="task-card-meta-left">
          <button
            type="button"
            className="drag-handle"
            aria-label={`Drag task ${task.title}`}
            {...dragHandleProps}
          >
            <GripVertical size={14} aria-hidden="true" />
          </button>
          <span className={`priority-badge ${prio.className}`}>
            <span aria-hidden="true">{prio.symbol}</span>
            {prio.label}
          </span>
          {task.description ? (
            <span
              className="task-desc-indicator"
              title="Has description"
              aria-label="Has description"
            >
              <AlignLeft size={12} aria-hidden="true" />
            </span>
          ) : null}
        </div>

        {!isOverlay ? (
          <div className="task-card-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEdit(task)}
              aria-label={`Edit ${task.title}`}
              title="Edit task"
            >
              <Pencil size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-danger"
              onClick={() => onDelete(task.id)}
              aria-label={`Delete ${task.title}`}
              title="Delete task"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {isOverlay ? (
        <div className="task-card-trigger">{cardBody}</div>
      ) : (
        <button
          type="button"
          className="task-card-trigger"
          onClick={() => onSelect?.(task)}
          aria-label={`View details for ${task.title}`}
        >
          {cardBody}
        </button>
      )}
    </article>
  );
}

function SortableTaskCard({ task, onSelect, onEdit, onDelete }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskCardInner
        task={task}
        isDragging={isDragging}
        onSelect={onSelect}
        onEdit={onEdit}
        onDelete={onDelete}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export function TaskCard({
  task,
  isOverlay,
  onSelect,
  onEdit,
  onDelete,
}: TaskCardProps) {
  if (isOverlay) {
    return (
      <TaskCardInner
        task={task}
        isOverlay
        onSelect={onSelect}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  return (
    <SortableTaskCard
      task={task}
      onSelect={onSelect}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}
