import { useId, useState, type FormEvent } from 'react';
import type { Column } from '../types/kanban.ts';
import { Modal } from './Modal.tsx';

interface DeleteColumnModalProps {
  open: boolean;
  column: Column | null;
  taskCount: number;
  otherColumns: Column[];
  onClose: () => void;
  onConfirm: (columnId: string, moveToColumnId: string | null) => void;
}

function DeleteColumnForm({
  column,
  taskCount,
  otherColumns,
  onClose,
  onConfirm,
}: Omit<DeleteColumnModalProps, 'open'> & { column: Column }) {
  const selectId = useId();
  const hasDestinations = otherColumns.length > 0;
  const [strategy, setStrategy] = useState<'move' | 'discard'>(
    hasDestinations ? 'move' : 'discard',
  );
  const [targetColumnId, setTargetColumnId] = useState(
    otherColumns[0]?.id ?? '',
  );

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    const moveTo =
      strategy === 'move' && targetColumnId ? targetColumnId : null;
    onConfirm(column.id, moveTo);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="modal-body">
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}>
          Column <strong>{column.title}</strong> currently holds{' '}
          <strong className="tabular-nums">
            {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
          </strong>
          . Choose what to do with them before removing this column.
        </p>

        {hasDestinations ? (
          <label className="delete-option-card">
            <input
              type="radio"
              name="delete-column-strategy"
              checked={strategy === 'move'}
              onChange={() => setStrategy('move')}
            />
            <div style={{ flex: 1 }}>
              <span className="delete-option-title">Move tasks to another column</span>
              <span className="delete-option-desc">
                Append all {taskCount} {taskCount === 1 ? 'task' : 'tasks'} to the selected stage.
              </span>
              {strategy === 'move' ? (
                <div style={{ marginTop: 8 }}>
                  <label htmlFor={selectId} className="sr-only">
                    Destination column
                  </label>
                  <select
                    id={selectId}
                    className="field-select"
                    value={targetColumnId}
                    onChange={(e) => setTargetColumnId(e.target.value)}
                  >
                    {otherColumns.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
          </label>
        ) : null}

        <label className="delete-option-card">
          <input
            type="radio"
            name="delete-column-strategy"
            checked={strategy === 'discard'}
            onChange={() => setStrategy('discard')}
          />
          <div>
            <span className="delete-option-title">Delete column and its tasks</span>
            <span className="delete-option-desc">
              Permanently remove the column and all {taskCount}{' '}
              {taskCount === 1 ? 'task' : 'tasks'} inside it.
            </span>
          </div>
        </label>
      </div>

      <div className="modal-footer">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          autoFocus
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-danger">
          {strategy === 'move' ? 'Move tasks & delete' : 'Delete all'}
        </button>
      </div>
    </form>
  );
}

export function DeleteColumnModal({
  open,
  column,
  taskCount,
  otherColumns,
  onClose,
  onConfirm,
}: DeleteColumnModalProps) {
  return (
    <Modal
      open={open && column !== null}
      title={column ? `Delete "${column.title}"?` : 'Delete column'}
      onClose={onClose}
    >
      {column ? (
        <DeleteColumnForm
          column={column}
          taskCount={taskCount}
          otherColumns={otherColumns}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}
