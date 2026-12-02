import { useCallback, useEffect, useReducer } from 'react';
import type { Column, Priority, Task } from '../types/kanban.ts';
import type { LmsImportTaskDraft } from '../utils/icsParser.ts';
import {
  boardReducer,
  type CreateTaskInput,
  type StoreState,
  type UpdateTaskInput,
} from './boardReducer.ts';
import { loadBoardFromStorage, saveBoardToStorage } from './storage.ts';

const UNDO_TIMEOUT_MS = 5000;

function initStoreState(): StoreState {
  const { columns, tasks } = loadBoardFromStorage();
  return {
    columns,
    tasks,
    searchQuery: '',
    filterPriority: 'all',
    deletedTask: null,
  };
}

export function useBoardStore() {
  const [state, dispatch] = useReducer(boardReducer, undefined, initStoreState);

  useEffect(() => {
    saveBoardToStorage(state.columns, state.tasks);
  }, [state.columns, state.tasks]);

  useEffect(() => {
    if (!state.deletedTask) return undefined;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'CLEAR_UNDO' });
    }, UNDO_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [state.deletedTask]);

  const addTask = useCallback((input: CreateTaskInput) => {
    dispatch({ type: 'ADD_TASK', payload: input });
  }, []);

  const updateTask = useCallback((input: UpdateTaskInput) => {
    dispatch({ type: 'UPDATE_TASK', payload: input });
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    dispatch({ type: 'DELETE_TASK', payload: { taskId } });
  }, []);

  const undoDeleteTask = useCallback(() => {
    dispatch({ type: 'UNDO_DELETE_TASK' });
  }, []);

  const dismissUndo = useCallback(() => {
    dispatch({ type: 'CLEAR_UNDO' });
  }, []);

  const moveTask = useCallback(
    (taskId: string, targetColumnId: string, overTaskId: string | null) => {
      dispatch({
        type: 'MOVE_TASK',
        payload: { taskId, targetColumnId, overTaskId },
      });
    },
    [],
  );

  const addColumn = useCallback((title: string, wipLimit?: number) => {
    dispatch({ type: 'ADD_COLUMN', payload: { title, wipLimit } });
  }, []);

  const updateColumn = useCallback(
    (id: string, title: string, wipLimit?: number) => {
      dispatch({ type: 'UPDATE_COLUMN', payload: { id, title, wipLimit } });
    },
    [],
  );

  const deleteColumn = useCallback(
    (columnId: string, moveToColumnId: string | null) => {
      dispatch({
        type: 'DELETE_COLUMN',
        payload: { columnId, moveToColumnId },
      });
    },
    [],
  );

  const setSearchQuery = useCallback((query: string) => {
    dispatch({ type: 'SET_SEARCH_QUERY', payload: query });
  }, []);

  const setFilterPriority = useCallback((priority: Priority | 'all') => {
    dispatch({ type: 'SET_FILTER_PRIORITY', payload: priority });
  }, []);

  const resetFilters = useCallback(() => {
    dispatch({ type: 'RESET_FILTERS' });
  }, []);

  const importBoard = useCallback((columns: Column[], tasks: Task[]) => {
    dispatch({ type: 'IMPORT_BOARD', payload: { columns, tasks } });
  }, []);

  const importLmsTasks = useCallback(
    (columnId: string, drafts: LmsImportTaskDraft[]) => {
      dispatch({ type: 'IMPORT_LMS_TASKS', payload: { columnId, drafts } });
    },
    [],
  );

  return {
    columns: state.columns,
    tasks: state.tasks,
    searchQuery: state.searchQuery,
    filterPriority: state.filterPriority,
    deletedTask: state.deletedTask,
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
  };
}
