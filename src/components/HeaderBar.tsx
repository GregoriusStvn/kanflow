import { useId, useRef, type ChangeEvent, type RefObject } from 'react';
import { Columns3, Download, ListChecks, Plus, Search, Upload, X } from 'lucide-react';
import type { Priority } from '../types/kanban.ts';

interface HeaderBarProps {
  searchQuery: string;
  filterPriority: Priority | 'all';
  totalTaskCount: number;
  visibleTaskCount: number;
  columnCount: number;
  isFiltering: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onFilterPriorityChange: (priority: Priority | 'all') => void;
  onNewTask: () => void;
  onExportJson: () => void;
  onImportFile: (file: File) => void;
}

const PRIORITY_OPTIONS: ReadonlyArray<{ value: Priority | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Med' },
  { value: 'low', label: 'Low' },
];

export function HeaderBar({
  searchQuery,
  filterPriority,
  totalTaskCount,
  visibleTaskCount,
  columnCount,
  isFiltering,
  searchInputRef,
  onSearchChange,
  onFilterPriorityChange,
  onNewTask,
  onExportJson,
  onImportFile,
}: HeaderBarProps) {
  const searchInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    event.target.value = '';
  }

  return (
    <header className="app-header">
      <a href="#board-main" className="skip-link">
        Skip to board
      </a>

      <div className="header-brand">
        <h1 className="header-title">KanFlow</h1>
        <span className="header-divider" aria-hidden="true" />
        <div className="header-stats" aria-label="Board summary">
          <span
            className={`header-stat-item ${isFiltering ? 'header-stat-item--filtered' : ''}`}
            aria-label={
              isFiltering
                ? `${visibleTaskCount} of ${totalTaskCount} tasks`
                : `${totalTaskCount} ${totalTaskCount === 1 ? 'task' : 'tasks'}`
            }
          >
            <ListChecks size={13} className="header-stat-icon" aria-hidden="true" />
            <span className="header-stat-value">
              {isFiltering ? (
                <>
                  {visibleTaskCount}
                  <span className="header-stat-total">/{totalTaskCount}</span>
                </>
              ) : (
                totalTaskCount
              )}
            </span>
            <span className="header-stat-label">
              {totalTaskCount === 1 && !isFiltering ? 'task' : 'tasks'}
            </span>
          </span>
          <span
            className="header-stat-item"
            aria-label={`${columnCount} ${columnCount === 1 ? 'column' : 'columns'}`}
          >
            <Columns3 size={13} className="header-stat-icon" aria-hidden="true" />
            <span className="header-stat-value">{columnCount}</span>
            <span className="header-stat-label">
              {columnCount === 1 ? 'column' : 'columns'}
            </span>
          </span>
        </div>
      </div>

      <div className="header-controls">
        <div className="search-box">
          <label htmlFor={searchInputId} className="sr-only">
            Search tasks by title or tag
          </label>
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            id={searchInputId}
            ref={searchInputRef}
            type="search"
            className="search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter title or tag..."
          />
          {searchQuery ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="kbd-hint search-kbd" aria-hidden="true">
              /
            </kbd>
          )}
        </div>

        <div className="priority-filter" role="group" aria-label="Filter by priority">
          {PRIORITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="filter-btn"
              aria-pressed={filterPriority === opt.value}
              onClick={() => onFilterPriorityChange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="header-actions">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-label="Import board JSON file"
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={15} aria-hidden="true" />
          Import
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onExportJson}
        >
          <Download size={15} aria-hidden="true" />
          Export
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onNewTask}
          disabled={columnCount === 0}
          title={columnCount === 0 ? 'Add a column first to create tasks' : undefined}
        >
          <Plus size={15} aria-hidden="true" />
          New task
          <kbd className="kbd-hint" aria-hidden="true">
            N
          </kbd>
        </button>
      </div>
    </header>
  );
}
