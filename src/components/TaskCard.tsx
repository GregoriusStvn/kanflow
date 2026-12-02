import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import type { Priority, Task } from '../types/kanban.ts';

interface TaskCardProps {
  task: Task;
  isOverlay?: boolean;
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

function TaskCardInner({
  task,
  isOverlay,
  isDragging,
  onEdit,
  onDelete,
  dragHandleProps,
}: {
  task: Task;
  isOverlay?: boolean;
  isDragging?: boolean;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  dragHandleProps?: Record<string, unknown>;
}) {
  const prio = PRIORITY_META[task.priority];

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

      <h3 className="task-title">{task.title}</h3>

      {task.description ? (
        <p className="task-description">{task.description}</p>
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
    </article>
  );
}

function SortableTaskCard({ task, onEdit, onDelete }: TaskCardProps) {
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
        onEdit={onEdit}
        onDelete={onDelete}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export function TaskCard({ task, isOverlay, onEdit, onDelete }: TaskCardProps) {
  if (isOverlay) {
    return (
      <TaskCardInner
        task={task}
        isOverlay
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  return <SortableTaskCard task={task} onEdit={onEdit} onDelete={onDelete} />;
}
