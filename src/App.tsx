import { useCallback, useEffect, useRef, useState } from 'react';
import { Board } from './components/Board.tsx';
import { ColumnModal } from './components/ColumnModal.tsx';
import { DeleteColumnModal } from './components/DeleteColumnModal.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { LmsImportModal } from './components/LmsImportModal.tsx';
import { TaskDetailModal } from './components/TaskDetailModal.tsx';
import { TaskModal } from './components/TaskModal.tsx';
import { ToastBar, type NoticeToast } from './components/ToastBar.tsx';
import { useFilteredBoard } from './hooks/useFilteredBoard.ts';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.ts';
import { exportBoardJson } from './store/storage.ts';
import { useBoardStore } from './store/useBoardStore.ts';
import { parseImportedBoard, type Column, type Priority, type Task } from './types/kanban.ts';
import type { LmsImportTaskDraft } from './utils/icsParser.ts';

type TaskModalState = {
  task: Task | null;
  defaultColumnId: string;
} | null;

type ColumnModalState = {
  column: Column | null;
} | null;

type DeleteColumnState = {
  column: Column;
  taskCount: number;
} | null;

export function App() {
  const {
    columns,
    tasks,
    searchQuery,
    filterPriority,
    deletedTask,
    addTask,
    updateTask,
    deleteTask,
    undoDeleteTask,
    dismissUndo,
    moveTask,
    addColumn,
    updateColumn,
    deleteColumn,
    setSearchQuery,
    setFilterPriority,
    resetFilters,
    importBoard,
    importLmsTasks,
  } = useBoardStore();

  const {
    filteredColumns,
    isFiltering,
    totalTaskCount,
    visibleTaskCount,
  } = useFilteredBoard(columns, tasks, searchQuery, filterPriority);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const [taskModal, setTaskModal] = useState<TaskModalState>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [columnModal, setColumnModal] = useState<ColumnModalState>(null);
  const [deleteColumnTarget, setDeleteColumnTarget] =
    useState<DeleteColumnState>(null);
  const [pendingIcsFile, setPendingIcsFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<NoticeToast | null>(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showNotice = useCallback((kind: 'success' | 'error', message: string) => {
    setNotice({ id: Date.now(), kind, message });
  }, []);

  const sortedColumns = [...columns].sort((a, b) => a.order - b.order);

  const openNewTaskModal = useCallback(
    (preferredColumnId?: string) => {
      const fallbackColumnId = sortedColumns[0]?.id;
      const targetColumnId = preferredColumnId ?? fallbackColumnId;
      if (!targetColumnId) {
        setColumnModal({ column: null });
        return;
      }
      setTaskModal({ task: null, defaultColumnId: targetColumnId });
    },
    [sortedColumns],
  );

  const focusSearchInput = useCallback(() => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  }, []);

  const resetSearchInput = useCallback(() => {
    setSearchQuery('');
  }, [setSearchQuery]);

  const selectedTask = selectedTaskId
    ? (tasks.find((t) => t.id === selectedTaskId) ?? null)
    : null;
  const selectedColumnTitle = selectedTask
    ? (columns.find((c) => c.id === selectedTask.columnId)?.title ?? '')
    : '';

  const isModalOpen =
    taskModal !== null ||
    selectedTask !== null ||
    columnModal !== null ||
    deleteColumnTarget !== null ||
    pendingIcsFile !== null;

  useKeyboardShortcuts({
    isModalOpen,
    hasActiveSearch: searchQuery.length > 0,
    onNewTask: () => openNewTaskModal(),
    onFocusSearch: focusSearchInput,
    onResetSearch: resetSearchInput,
  });

  function handleSaveTask(data: {
    id?: string;
    columnId: string;
    title: string;
    description?: string;
    dueDate?: string;
    priority: Priority;
    tags: string[];
  }): void {
    if (data.id) {
      updateTask({
        id: data.id,
        columnId: data.columnId,
        title: data.title,
        description: data.description,
        dueDate: data.dueDate,
        priority: data.priority,
        tags: data.tags,
      });
    } else {
      addTask({
        columnId: data.columnId,
        title: data.title,
        description: data.description,
        dueDate: data.dueDate,
        priority: data.priority,
        tags: data.tags,
      });
    }
  }

  function handleImportLms(
    columnId: string,
    drafts: LmsImportTaskDraft[],
    summary: { addedCount: number; updatedCount: number },
  ): void {
    importLmsTasks(columnId, drafts);
    showNotice(
      'success',
      `Imported ${summary.addedCount} new, updated ${summary.updatedCount} LMS tasks`,
    );
  }

  function handleSaveColumn(data: {
    id?: string;
    title: string;
    wipLimit?: number;
  }): void {
    if (data.id) {
      updateColumn(data.id, data.title, data.wipLimit);
    } else {
      addColumn(data.title, data.wipLimit);
    }
  }

  function handleRequestDeleteColumn(column: Column, taskCount: number): void {
    if (taskCount === 0) {
      deleteColumn(column.id, null);
      return;
    }
    setDeleteColumnTarget({ column, taskCount });
  }

  function handleExportJson(): void {
    exportBoardJson(sortedColumns, tasks);
    showNotice(
      'success',
      `Exported ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} across ${sortedColumns.length} columns.`,
    );
  }

  async function handleImportFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      const trimmed = text.replace(/^\uFEFF/, '').trimStart();
      const lowerName = file.name.toLowerCase();
      const isIcs =
        trimmed.includes('BEGIN:VCALENDAR') ||
        (lowerName.endsWith('.ics') &&
          !trimmed.startsWith('{') &&
          !trimmed.startsWith('['));

      if (isIcs) {
        setPendingIcsFile(file);
        return;
      }

      const isJson =
        lowerName.endsWith('.json') ||
        trimmed.startsWith('{') ||
        trimmed.startsWith('[');

      if (!isJson) {
        showNotice(
          'error',
          'Unsupported file format. Choose a KanFlow backup (.json) or an LMS calendar export (.ics).',
        );
        return;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(text);
      } catch {
        showNotice('error', 'Could not read file: invalid JSON syntax.');
        return;
      }

      const validated = parseImportedBoard(parsedJson);

      if (!validated.ok) {
        showNotice('error', validated.error);
        return;
      }

      importBoard(validated.columns, validated.tasks);
      showNotice(
        'success',
        `Imported ${validated.tasks.length} ${validated.tasks.length === 1 ? 'task' : 'tasks'} across ${validated.columns.length} columns.`,
      );
    } catch {
      showNotice('error', 'Could not read the selected file.');
    }
  }

  return (
    <>
      <HeaderBar
        searchQuery={searchQuery}
        filterPriority={filterPriority}
        totalTaskCount={totalTaskCount}
        visibleTaskCount={visibleTaskCount}
        columnCount={sortedColumns.length}
        isFiltering={isFiltering}
        searchInputRef={searchInputRef}
        onSearchChange={setSearchQuery}
        onFilterPriorityChange={setFilterPriority}
        onNewTask={() => openNewTaskModal()}
        onExportJson={handleExportJson}
        onImportFile={handleImportFile}
      />

      <Board
        filteredColumns={filteredColumns}
        allTasks={tasks}
        isFiltering={isFiltering}
        searchQuery={searchQuery}
        filterPriority={filterPriority}
        visibleTaskCount={visibleTaskCount}
        onMoveTask={moveTask}
        onAddTask={(columnId) => openNewTaskModal(columnId)}
        onSelectTask={(task) => setSelectedTaskId(task.id)}
        onEditTask={(task) =>
          setTaskModal({ task, defaultColumnId: task.columnId })
        }
        onDeleteTask={deleteTask}
        onAddColumn={() => setColumnModal({ column: null })}
        onEditColumn={(column) => setColumnModal({ column })}
        onDeleteColumn={handleRequestDeleteColumn}
        onResetFilters={resetFilters}
      />

      <TaskModal
        open={taskModal !== null}
        columns={sortedColumns}
        initialTask={taskModal?.task ?? null}
        defaultColumnId={taskModal?.defaultColumnId ?? sortedColumns[0]?.id ?? ''}
        onClose={() => setTaskModal(null)}
        onSave={handleSaveTask}
      />

      <TaskDetailModal
        task={selectedTask}
        columnTitle={selectedColumnTitle}
        onClose={() => setSelectedTaskId(null)}
        onEdit={(task) => {
          setSelectedTaskId(null);
          setTaskModal({ task, defaultColumnId: task.columnId });
        }}
        onDelete={(taskId) => {
          deleteTask(taskId);
          setSelectedTaskId(null);
        }}
      />

      <ColumnModal
        open={columnModal !== null}
        initialColumn={columnModal?.column ?? null}
        onClose={() => setColumnModal(null)}
        onSave={handleSaveColumn}
      />

      <DeleteColumnModal
        open={deleteColumnTarget !== null}
        column={deleteColumnTarget?.column ?? null}
        taskCount={deleteColumnTarget?.taskCount ?? 0}
        otherColumns={
          deleteColumnTarget
            ? sortedColumns.filter((c) => c.id !== deleteColumnTarget.column.id)
            : []
        }
        onClose={() => setDeleteColumnTarget(null)}
        onConfirm={deleteColumn}
      />

      <LmsImportModal
        open={pendingIcsFile !== null}
        initialFile={pendingIcsFile}
        columns={sortedColumns}
        existingTasks={tasks}
        defaultColumnId={sortedColumns[0]?.id ?? ''}
        onClose={() => setPendingIcsFile(null)}
        onImport={handleImportLms}
      />

      <ToastBar
        deletedTask={deletedTask}
        notice={notice}
        onUndoDelete={undoDeleteTask}
        onDismissUndo={dismissUndo}
        onDismissNotice={() => setNotice(null)}
      />
    </>
  );
}

export default App;
