import { useId, useState, type FormEvent } from 'react';
import type { Column } from '../types/kanban.ts';
import { Modal } from './Modal.tsx';

interface ColumnModalProps {
  open: boolean;
  initialColumn: Column | null;
  onClose: () => void;
  onSave: (data: { id?: string; title: string; wipLimit?: number }) => void;
}

function ColumnForm({
  initialColumn,
  onClose,
  onSave,
}: Omit<ColumnModalProps, 'open'>) {
  const titleId = useId();
  const titleErrId = useId();
  const wipId = useId();
  const wipErrId = useId();

  const [title, setTitle] = useState(initialColumn?.title ?? '');
  const [titleTouched, setTitleTouched] = useState(false);
  const [wipInput, setWipInput] = useState(
    initialColumn?.wipLimit !== undefined ? String(initialColumn.wipLimit) : '',
  );
  const [wipTouched, setWipTouched] = useState(false);

  const titleError =
    titleTouched && title.trim().length === 0
      ? 'Enter a column title.'
      : null;

  let wipError: string | null = null;
  const trimmedWip = wipInput.trim();
  if (wipTouched && trimmedWip.length > 0) {
    const parsed = Number(trimmedWip);
    if (!Number.isInteger(parsed) || parsed < 1) {
      wipError = 'WIP limit must be a whole number of 1 or higher.';
    }
  }

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    setTitleTouched(true);
    setWipTouched(true);

    if (title.trim().length === 0) return;

    let parsedWip: number | undefined;
    if (trimmedWip.length > 0) {
      const candidate = Number(trimmedWip);
      if (!Number.isInteger(candidate) || candidate < 1) {
        return;
      }
      parsedWip = candidate;
    }

    onSave({
      ...(initialColumn ? { id: initialColumn.id } : {}),
      title: title.trim(),
      wipLimit: parsedWip,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="modal-body">
        <div className="field-group">
          <label htmlFor={titleId} className="field-label">
            Column title
            <span className="field-hint">Required</span>
          </label>
          <input
            id={titleId}
            type="text"
            className="field-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTitleTouched(true)}
            aria-invalid={titleError ? 'true' : undefined}
            aria-describedby={titleError ? titleErrId : undefined}
            placeholder="e.g. QA Verification"
            maxLength={50}
            autoFocus
          />
          {titleError ? (
            <p id={titleErrId} className="field-error" role="alert">
              {titleError}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor={wipId} className="field-label">
            WIP limit
            <span className="field-hint">Optional</span>
          </label>
          <input
            id={wipId}
            type="number"
            min={1}
            step={1}
            className="field-input"
            value={wipInput}
            onChange={(e) => setWipInput(e.target.value)}
            onBlur={() => setWipTouched(true)}
            aria-invalid={wipError ? 'true' : undefined}
            aria-describedby={wipError ? wipErrId : undefined}
            placeholder="Leave empty for unlimited"
          />
          {wipError ? (
            <p id={wipErrId} className="field-error" role="alert">
              {wipError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {initialColumn ? 'Save column' : 'Add column'}
        </button>
      </div>
    </form>
  );
}

export function ColumnModal({
  open,
  initialColumn,
  onClose,
  onSave,
}: ColumnModalProps) {
  return (
    <Modal
      open={open}
      title={initialColumn ? 'Edit column' : 'New column'}
      onClose={onClose}
    >
      <ColumnForm
        initialColumn={initialColumn}
        onClose={onClose}
        onSave={onSave}
      />
    </Modal>
  );
}
