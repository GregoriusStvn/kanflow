import { useMemo } from 'react';
import type { Column, Priority, Task } from '../types/kanban.ts';

export interface FilteredColumn {
  column: Column;
  visibleTasks: Task[];
  totalCount: number;
  isOverWip: boolean;
}

export interface FilteredBoardResult {
  filteredColumns: FilteredColumn[];
  isFiltering: boolean;
  totalTaskCount: number;
  visibleTaskCount: number;
}

export function useFilteredBoard(
  columns: Column[],
  tasks: Task[],
  searchQuery: string,
  filterPriority: Priority | 'all',
): FilteredBoardResult {
  return useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const isFiltering = normalizedQuery.length > 0 || filterPriority !== 'all';

    const sortedColumns = [...columns].sort((a, b) => a.order - b.order);

    const filteredColumns: FilteredColumn[] = sortedColumns.map((column) => {
      const columnTasks = tasks
        .filter((t) => t.columnId === column.id)
        .sort((a, b) => a.order - b.order);

      const visibleTasks = columnTasks.filter((task) => {
        if (filterPriority !== 'all' && task.priority !== filterPriority) {
          return false;
        }
        if (normalizedQuery.length > 0) {
          const titleMatches = task.title.toLowerCase().includes(normalizedQuery);
          const tagMatches = task.tags.some((tag) =>
            tag.toLowerCase().includes(normalizedQuery),
          );
          if (!titleMatches && !tagMatches) {
            return false;
          }
        }
        return true;
      });

      const totalCount = columnTasks.length;
      const isOverWip =
        column.wipLimit !== undefined && totalCount > column.wipLimit;

      return {
        column,
        visibleTasks,
        totalCount,
        isOverWip,
      };
    });

    const visibleTaskCount = filteredColumns.reduce(
      (sum, entry) => sum + entry.visibleTasks.length,
      0,
    );

    return {
      filteredColumns,
      isFiltering,
      totalTaskCount: tasks.length,
      visibleTaskCount,
    };
  }, [columns, tasks, searchQuery, filterPriority]);
}
