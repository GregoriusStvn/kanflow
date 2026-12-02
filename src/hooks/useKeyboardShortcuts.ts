import { useEffect } from 'react';

interface KeyboardShortcutsOptions {
  isModalOpen: boolean;
  hasActiveSearch: boolean;
  onNewTask: () => void;
  onFocusSearch: () => void;
  onResetSearch: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function useKeyboardShortcuts({
  isModalOpen,
  hasActiveSearch,
  onNewTask,
  onFocusSearch,
  onResetSearch,
}: KeyboardShortcutsOptions): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (isModalOpen) return;

      if (event.key === 'Escape') {
        const activeEl = document.activeElement;
        const isSearchFocused =
          activeEl instanceof HTMLInputElement && activeEl.type === 'search';
        if (hasActiveSearch || isSearchFocused) {
          event.preventDefault();
          onResetSearch();
          if (activeEl instanceof HTMLElement) {
            activeEl.blur();
          }
        }
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target)) return;

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        onNewTask();
      } else if (event.key === '/') {
        event.preventDefault();
        onFocusSearch();
        const activeEl = document.activeElement;
        if (activeEl instanceof HTMLInputElement) {
          const prevValue = activeEl.value;
          const handleBeforeInput = (inputEvent: InputEvent): void => {
            if (inputEvent.data === '/') {
              inputEvent.preventDefault();
            }
          };
          const handleInput = (): void => {
            if (prevValue === '' && activeEl.value === '/') {
              onResetSearch();
            }
          };
          activeEl.addEventListener('beforeinput', handleBeforeInput, {
            once: true,
          });
          activeEl.addEventListener('input', handleInput, { once: true });
          window.setTimeout(() => {
            activeEl.removeEventListener('beforeinput', handleBeforeInput);
            activeEl.removeEventListener('input', handleInput);
          }, 80);
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isModalOpen,
    hasActiveSearch,
    onNewTask,
    onFocusSearch,
    onResetSearch,
  ]);
}
