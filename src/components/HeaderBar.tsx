import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  Columns3,
  Download,
  ListChecks,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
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
  const triggerId = useId();
  const menuId = useId();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const menuGroupRef = useRef<HTMLDivElement>(null);
  const focusFirstOnOpenRef = useRef(false);

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const popover = popoverRef.current;
    if (!popover) return undefined;

    function handleToggle(event: Event): void {
      if (!popover) return;
      const isOpen = 'newState' in event && event.newState === 'open';
      setMenuOpen(isOpen);

      if (isOpen) {
        if (
          typeof CSS !== 'undefined' &&
          !CSS.supports('position-area', 'block-end') &&
          triggerRef.current
        ) {
          const rect = triggerRef.current.getBoundingClientRect();
          popover.style.position = 'fixed';
          popover.style.inset = 'auto';
          popover.style.margin = '0';
          popover.style.top = `${Math.round(rect.bottom + 4)}px`;
          const popoverWidth = popover.offsetWidth;
          const maxLeft = Math.max(8, window.innerWidth - popoverWidth - 8);
          const clampedLeft = Math.max(
            8,
            Math.min(rect.right - popoverWidth, maxLeft),
          );
          popover.style.left = `${Math.round(clampedLeft)}px`;
        }

        if (focusFirstOnOpenRef.current) {
          focusFirstOnOpenRef.current = false;
          menuGroupRef.current
            ?.querySelector<HTMLButtonElement>('button')
            ?.focus();
        }
      } else {
        focusFirstOnOpenRef.current = false;
      }
    }

    function handlePopoverKeyDown(event: globalThis.KeyboardEvent): void {
      if (!popover) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        popover.hidePopover?.();
        triggerRef.current?.focus();
      } else if (event.key === 'Tab') {
        triggerRef.current?.focus();
        popover.hidePopover?.();
      }
    }

    popover.addEventListener('toggle', handleToggle);
    popover.addEventListener('keydown', handlePopoverKeyDown);
    return () => {
      popover.removeEventListener('toggle', handleToggle);
      popover.removeEventListener('keydown', handlePopoverKeyDown);
    };
  }, []);

  useEffect(() => {
    const menuGroup = menuGroupRef.current;
    if (!menuGroup) return undefined;

    const supportsFocusGroup =
      typeof HTMLElement !== 'undefined' &&
      'focusGroup' in HTMLElement.prototype;

    if (supportsFocusGroup) {
      return undefined;
    }

    menuGroup.setAttribute('role', 'menu');
    const items = Array.from(
      menuGroup.querySelectorAll<HTMLButtonElement>('button'),
    );
    for (const item of items) {
      item.setAttribute('role', 'menuitem');
    }

    function handleMenuKeyDown(event: globalThis.KeyboardEvent): void {
      if (!menuGroup) return;
      const enabledItems = Array.from(
        menuGroup.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
      );
      if (enabledItems.length === 0) return;

      const activeEl = document.activeElement;
      const currentIndex =
        activeEl instanceof HTMLButtonElement
          ? enabledItems.indexOf(activeEl)
          : -1;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const nextIndex =
          currentIndex === -1 ? 0 : (currentIndex + 1) % enabledItems.length;
        enabledItems[nextIndex]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const nextIndex =
          currentIndex <= 0 ? enabledItems.length - 1 : currentIndex - 1;
        enabledItems[nextIndex]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        enabledItems[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        enabledItems[enabledItems.length - 1]?.focus();
      }
    }

    menuGroup.addEventListener('keydown', handleMenuKeyDown);
    return () => {
      menuGroup.removeEventListener('keydown', handleMenuKeyDown);
    };
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    event.target.value = '';
  }

  function handleTriggerClick(): void {
    if (
      typeof HTMLButtonElement !== 'undefined' &&
      !('commandForElement' in HTMLButtonElement.prototype)
    ) {
      popoverRef.current?.togglePopover?.();
    }
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (menuOpen) {
        menuGroupRef.current
          ?.querySelector<HTMLButtonElement>('button')
          ?.focus();
      } else {
        focusFirstOnOpenRef.current = true;
        popoverRef.current?.showPopover?.();
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (!menuOpen) {
        focusFirstOnOpenRef.current = true;
      }
    } else if (event.key === 'Escape' && menuOpen) {
      event.preventDefault();
      event.stopPropagation();
      popoverRef.current?.hidePopover?.();
    }
  }

  function handleImportClick(): void {
    popoverRef.current?.hidePopover?.();
    fileInputRef.current?.click();
  }

  function handleExportClick(): void {
    popoverRef.current?.hidePopover?.();
    onExportJson();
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
          accept=".json,.ics,application/json,text/calendar"
          className="sr-only"
          aria-label="Import JSON board or LMS .ics calendar file"
          onChange={handleFileChange}
        />
        <button
          id={triggerId}
          ref={triggerRef}
          type="button"
          className="btn btn-secondary data-menu-trigger"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onPointerDown={() => {
            focusFirstOnOpenRef.current = false;
          }}
          onClick={handleTriggerClick}
          onKeyDown={handleTriggerKeyDown}
          {...({
            commandfor: menuId,
            command: 'toggle-popover',
          } as Record<string, string>)}
        >
          <ArrowUpDown size={15} aria-hidden="true" />
          Data
          <ChevronDown
            size={13}
            className="data-menu-chevron"
            aria-hidden="true"
          />
        </button>
        <div
          id={menuId}
          ref={popoverRef}
          className="data-menu-popover"
          {...({ popover: 'auto' } as Record<string, string>)}
        >
          <div
            ref={menuGroupRef}
            className="data-menu-list"
            aria-labelledby={triggerId}
            {...({ focusgroup: 'menu nomemory' } as Record<string, string>)}
          >
            <button
              type="button"
              className="data-menu-item"
              onClick={handleImportClick}
            >
              <Upload size={14} aria-hidden="true" />
              <span>Import</span>
              <span className="data-menu-hint" aria-hidden="true">
                .json / .ics
              </span>
            </button>
            <button
              type="button"
              className="data-menu-item"
              onClick={handleExportClick}
            >
              <Download size={14} aria-hidden="true" />
              <span>Export</span>
              <span className="data-menu-hint" aria-hidden="true">
                .json
              </span>
            </button>
          </div>
        </div>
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
