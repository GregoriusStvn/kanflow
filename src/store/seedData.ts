import type { Column, Task } from '../types/kanban.ts';

export function createSeedBoard(): { columns: Column[]; tasks: Task[] } {
  const columns: Column[] = [
    { id: 'col-backlog', title: 'Backlog', order: 0 },
    { id: 'col-in-progress', title: 'In Progress', order: 1, wipLimit: 3 },
    { id: 'col-review', title: 'Review', order: 2, wipLimit: 2 },
    { id: 'col-done', title: 'Done', order: 3 },
  ];

  return { columns, tasks: [] };
}
