import { X } from 'lucide-react';
import type { DeletedTaskSnapshot } from '../types/kanban.ts';

export interface NoticeToast {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

interface ToastBarProps {
  deletedTask: DeletedTaskSnapshot | null;
  notice: NoticeToast | null;
  onUndoDelete: () => void;
  onDismissUndo: () => void;
  onDismissNotice: () => void;
}

export function ToastBar({
  deletedTask,
  notice,
  onUndoDelete,
  onDismissUndo,
  onDismissNotice,
}: ToastBarProps) {
  if (!deletedTask && !notice) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {notice ? (
        <div
          key={notice.id}
          className={`toast-item toast-item--${notice.kind}`}
          role={notice.kind === 'error' ? 'alert' : 'status'}
        >
          <span className="toast-message">{notice.message}</span>
          <div className="toast-actions">
            <button
              type="button"
              className="toast-close-btn"
              onClick={onDismissNotice}
              aria-label="Dismiss notification"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {deletedTask ? (
        <div key={deletedTask.deletedAt} className="toast-item" role="status">
          <span className="toast-message">
            Deleted <strong>{deletedTask.task.title}</strong>
          </span>
          <div className="toast-actions">
            <button
              type="button"
              className="toast-undo-btn"
              onClick={onUndoDelete}
            >
              Undo
            </button>
            <button
              type="button"
              className="toast-close-btn"
              onClick={onDismissUndo}
              aria-label="Dismiss undo notification"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="toast-progress" aria-hidden="true" />
        </div>
      ) : null}
    </div>
  );
}
