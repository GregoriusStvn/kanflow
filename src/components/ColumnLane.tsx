import { useId } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import type { FilteredColumn } from '../hooks/useFilteredBoard.ts';
import type { Task } from '../types/kanban.ts';
import { TaskCard } from './TaskCard.tsx';

interface ColumnLaneProps {
  entry: FilteredColumn;
  isFiltering: boolean;
  onAddTask: (columnId: string) => void;
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onEditColumn: (column: FilteredColumn['column']) => void;
  onDeleteColumn: (column: FilteredColumn['column'], taskCount: number) => void;
}

export function ColumnLane({
  entry,
  isFiltering,
  onAddTask,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onEditColumn,
  onDeleteColumn,
}: ColumnLaneProps) {
  const { column, visibleTasks, totalCount, isOverWip } = entry;
  const headingId = useId();

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', columnId: column.id },
  });

  const countLabel =
    column.wipLimit !== undefined
      ? `${totalCount} / ${column.wipLimit}`
      : String(totalCount);

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={[
        'column-lane',
        isOver ? 'column-lane--over' : '',
        isOverWip ? 'column-lane--wip-exceeded' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="column-header">
        <div className="column-title-group">
          <h2 id={headingId} className="column-title" title={column.title}>
            {column.title}
          </h2>
          <span
            className={`column-count ${isOverWip ? 'column-count--over' : ''}`}
            aria-label={
              column.wipLimit !== undefined
                ? `${totalCount} tasks out of WIP limit ${column.wipLimit}`
                : `${totalCount} tasks`
            }
          >
            {countLabel}
          </span>
          {isOverWip ? (
            <span className="wip-alert-badge" title="Work-in-progress limit exceeded">
              <AlertTriangle size={11} aria-hidden="true" />
              WIP
            </span>
          ) : null}
        </div>

        <div className="column-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onAddTask(column.id)}
            aria-label={`Add task to ${column.title}`}
            title="Add task"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEditColumn(column)}
            aria-label={`Edit column ${column.title}`}
            title="Edit column"
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDeleteColumn(column, totalCount)}
            aria-label={`Delete column ${column.title}`}
            title="Delete column"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <SortableContext
        items={visibleTasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="column-tasks">
          {visibleTasks.length > 0 ? (
            visibleTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onSelect={onSelectTask}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))
          ) : (
            <div className="column-empty">
              {totalCount === 0 ? (
                <>
                  <p className="column-empty-text">No tasks in this column yet.</p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onAddTask(column.id)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    Add task
                  </button>
                </>
              ) : isFiltering ? (
                <p className="column-empty-text">
                  0 of {totalCount} {totalCount === 1 ? 'task' : 'tasks'} match current filter.
                </p>
              ) : null}
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
