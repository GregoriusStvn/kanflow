import type { Column, Task } from '../types/kanban.ts';

export function createSeedBoard(): { columns: Column[]; tasks: Task[] } {
  const now = new Date().toISOString();

  const columns: Column[] = [
    { id: 'col-backlog', title: 'Backlog', order: 0 },
    { id: 'col-in-progress', title: 'In Progress', order: 1, wipLimit: 3 },
    { id: 'col-review', title: 'Review', order: 2, wipLimit: 2 },
    { id: 'col-done', title: 'Done', order: 3 },
  ];

  const tasks: Task[] = [
    {
      id: 'task-seed-1',
      columnId: 'col-backlog',
      title: 'Add keyboard focus-visible audit across modals',
      description: 'Verify Tab order and Escape dismissal inside native <dialog> panels without manual traps.',
      priority: 'medium',
      tags: ['a11y', 'dialog'],
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-2',
      columnId: 'col-backlog',
      title: 'Validate JSON import rejects malformed column IDs',
      description: 'Return field-level error messages when tasks reference missing columns or invalid priority.',
      priority: 'high',
      tags: ['ts', 'validation'],
      order: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-3',
      columnId: 'col-backlog',
      title: 'Check mobile horizontal scroll snap on 375px viewport',
      priority: 'low',
      tags: ['css', 'responsive'],
      order: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-4',
      columnId: 'col-in-progress',
      title: 'Preserve full column order when dragging under active filter',
      description: 'Compute insertion index against unfiltered column tasks so hidden cards keep their positions.',
      priority: 'high',
      tags: ['dnd', 'state'],
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-5',
      columnId: 'col-in-progress',
      title: 'Wire 5-second undo toast for deleted tasks',
      description: 'Restore deleted card to its original column and order index when Undo is triggered.',
      priority: 'medium',
      tags: ['ux', 'storage'],
      order: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-6',
      columnId: 'col-review',
      title: 'Verify WIP limit indicator against unfiltered task count',
      description: 'Keep column over-limit alert visible even when priority or search filters hide cards.',
      priority: 'high',
      tags: ['wip', 'a11y'],
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'task-seed-7',
      columnId: 'col-done',
      title: 'Configure OKLCH paper-and-ink design tokens',
      description: 'Set IBM Plex Sans/Mono pairing, burnt terracotta accent, and WCAG AA contrast ratios.',
      priority: 'low',
      tags: ['css', 'tokens'],
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { columns, tasks };
}
