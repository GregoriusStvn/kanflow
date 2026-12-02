import { useState } from 'react';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { FilteredColumn } from '../hooks/useFilteredBoard.ts';
import type { Column, Priority, Task } from '../types/kanban.ts';
import { ColumnLane } from './ColumnLane.tsx';
import { TaskCard } from './TaskCard.tsx';

interface BoardProps {
  filteredColumns: FilteredColumn[];
  allTasks: Task[];
  isFiltering: boolean;
  searchQuery: string;
  filterPriority: Priority | 'all';
  visibleTaskCount: number;
  onMoveTask: (
    taskId: string,
    targetColumnId: string,
    overTaskId: string | null,
  ) => void;
  onAddTask: (columnId: string) => void;
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onAddColumn: () => void;
  onEditColumn: (column: Column) => void;
  onDeleteColumn: (column: Column, taskCount: number) => void;
  onResetFilters: () => void;
}

export function Board({
  filteredColumns,
  allTasks,
  isFiltering,
  searchQuery,
  filterPriority,
  visibleTaskCount,
  onMoveTask,
  onAddTask,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onAddColumn,
  onEditColumn,
  onDeleteColumn,
  onResetFilters,
}: BoardProps) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const activeTask = activeTaskId
    ? allTasks.find((t) => t.id === activeTaskId) ?? null
    : null;

  function isColumnId(id: string): boolean {
    return filteredColumns.some((entry) => entry.column.id === id);
  }

  function resolveColumnId(id: string): string | null {
    if (isColumnId(id)) return id;
    const task = allTasks.find((t) => t.id === id);
    return task ? task.columnId : null;
  }

  function handleDragStart(event: DragStartEvent): void {
    setActiveTaskId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent): void {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeColId = resolveColumnId(activeId);
    const overColId = resolveColumnId(overId);

    if (!activeColId || !overColId || activeColId === overColId) return;

    const overTaskId = isColumnId(overId) ? null : overId;
    onMoveTask(activeId, overColId, overTaskId);
  }

  function handleDragEnd(event: DragEndEvent): void {
    setActiveTaskId(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const activeColId = resolveColumnId(activeId);
    const overColId = resolveColumnId(overId);
    if (!activeColId || !overColId) return;

    const overTaskId = isColumnId(overId) ? null : overId;
    onMoveTask(activeId, overColId, overTaskId);
  }

  function handleDragCancel(): void {
    setActiveTaskId(null);
  }

  return (
    <main id="board-main" className="board-main">
      {isFiltering && visibleTaskCount === 0 && filteredColumns.length > 0 ? (
        <div className="filter-banner" role="status">
          <p className="filter-banner-text">
            No tasks match{' '}
            {searchQuery.trim() ? (
              <>
                query <strong>"{searchQuery.trim()}"</strong>
              </>
            ) : null}
            {searchQuery.trim() && filterPriority !== 'all' ? ' and ' : null}
            {filterPriority !== 'all' ? (
              <>
                priority <strong>{filterPriority}</strong>
              </>
            ) : null}
            .
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onResetFilters}
          >
            Clear filters
          </button>
        </div>
      ) : null}

      {filteredColumns.length === 0 ? (
        <div className="board-empty">
          <h2 className="board-empty-title">No columns on this board</h2>
          <p className="board-empty-desc">
            Create your first column to organize tasks across stages.
          </p>
          <button type="button" className="btn btn-primary" onClick={onAddColumn}>
            <Plus size={15} aria-hidden="true" />
            Add first column
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="board-scroll">
            {filteredColumns.map((entry) => (
              <ColumnLane
                key={entry.column.id}
                entry={entry}
                isFiltering={isFiltering}
                onAddTask={onAddTask}
                onSelectTask={onSelectTask}
                onEditTask={onEditTask}
                onDeleteTask={onDeleteTask}
                onEditColumn={onEditColumn}
                onDeleteColumn={onDeleteColumn}
              />
            ))}

            <button
              type="button"
              className="add-column-lane"
              onClick={onAddColumn}
              title="Add column"
            >
              <Plus size={15} aria-hidden="true" />
              <span className="add-column-label">Add column</span>
            </button>
          </div>

          <DragOverlay>
            {activeTask ? (
              <TaskCard
                task={activeTask}
                isOverlay
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </main>
  );
}
