import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { AlertCircle, CalendarPlus, CheckCircle2, FileUp } from 'lucide-react';
import { loadLmsSettings, saveLmsSettings } from '../store/storage.ts';
import type { Column, Priority, Task } from '../types/kanban.ts';
import {
  mapEventsToLmsDrafts,
  parseIcsCalendar,
  summarizeLmsImport,
  type LmsImportSettings,
  type LmsImportTaskDraft,
  type ParsedIcsEvent,
} from '../utils/icsParser.ts';
import { Modal } from './Modal.tsx';

interface LmsImportModalProps {
  open: boolean;
  initialFile: File | null;
  columns: Column[];
  existingTasks: Task[];
  defaultColumnId: string;
  onClose: () => void;
  onImport: (
    columnId: string,
    drafts: LmsImportTaskDraft[],
    summary: { addedCount: number; updatedCount: number },
  ) => void;
}

const PRIORITY_META: Record<
  Priority,
  { label: string; symbol: string; className: string }
> = {
  high: { label: 'High', symbol: '▲', className: 'priority-badge--high' },
  medium: { label: 'Med', symbol: '■', className: 'priority-badge--medium' },
  low: { label: 'Low', symbol: '▼', className: 'priority-badge--low' },
};

const HORIZON_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '14', label: 'Next 14 days' },
  { value: '30', label: 'Next 30 days' },
  { value: '60', label: 'Next 60 days' },
  { value: 'all', label: 'All upcoming' },
];

function formatPreviewDueDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function getHorizonSelectValue(horizonDays: number | null): string {
  if (horizonDays === null) return 'all';
  if (horizonDays === 14 || horizonDays === 30 || horizonDays === 60) {
    return String(horizonDays);
  }
  return '30';
}

function LmsImportForm({
  initialFile,
  columns,
  existingTasks,
  defaultColumnId,
  onClose,
  onImport,
}: Omit<LmsImportModalProps, 'open'>) {
  const fileInputId = useId();
  const columnFieldId = useId();
  const skipPastId = useId();
  const horizonFieldId = useId();
  const autoPrioId = useId();
  const highDaysId = useId();
  const medDaysId = useId();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [targetColumnId, setTargetColumnId] = useState(
    defaultColumnId || columns[0]?.id || '',
  );
  const [settings, setSettings] = useState<Omit<LmsImportSettings, 'targetColumnId'>>(
    () => loadLmsSettings(),
  );

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedEvents, setParsedEvents] = useState<ParsedIcsEvent[] | null>(null);
  const [skippedCount, setSkippedCount] = useState(0);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  function updateSettings(
    updater: (
      prev: Omit<LmsImportSettings, 'targetColumnId'>,
    ) => Omit<LmsImportSettings, 'targetColumnId'>,
  ): void {
    setSettings((prev) => {
      const next = updater(prev);
      saveLmsSettings(next);
      return next;
    });
  }

  const applyIcsText = useCallback((name: string, text: string): void => {
    const result = parseIcsCalendar(text);
    setFileName(name);
    if (!result.ok) {
      setParsedEvents(null);
      setSkippedCount(0);
      setParseError(result.error);
      return;
    }
    setParseError(null);
    setParsedEvents(result.events);
    setSkippedCount(result.skippedCount);
  }, []);

  const applyIcsReadError = useCallback((name: string): void => {
    setFileName(name);
    setParsedEvents(null);
    setSkippedCount(0);
    setParseError('Could not read the selected .ics file.');
  }, []);

  async function processIcsFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      applyIcsText(file.name, text);
    } catch {
      applyIcsReadError(file.name);
    }
  }

  useEffect(() => {
    if (!initialFile) return undefined;
    let cancelled = false;

    initialFile
      .text()
      .then((text) => {
        if (!cancelled) {
          applyIcsText(initialFile.name, text);
        }
      })
      .catch(() => {
        if (!cancelled) {
          applyIcsReadError(initialFile.name);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialFile, applyIcsText, applyIcsReadError]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (file) {
      void processIcsFile(file);
    }
    event.target.value = '';
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>): void {
    event.preventDefault();
    event.stopPropagation();
    if (!isDraggingOver) {
      setIsDraggingOver(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLButtonElement>): void {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(false);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>): void {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      void processIcsFile(file);
    }
  }

  function handleHorizonChange(value: string): void {
    const horizonDays = value === 'all' ? null : Number.parseInt(value, 10);
    updateSettings((prev) => ({
      ...prev,
      horizonDays: Number.isFinite(horizonDays) ? horizonDays : null,
    }));
  }

  function handleThresholdChange(
    field: 'highPriorityDays' | 'mediumPriorityDays',
    rawValue: string,
  ): void {
    const parsed = Number.parseInt(rawValue, 10);
    const clamped = Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(365, parsed));
    updateSettings((prev) => ({
      ...prev,
      [field]: clamped,
    }));
  }

  const previewData = useMemo(() => {
    if (!parsedEvents) return null;
    const fullSettings: LmsImportSettings = {
      targetColumnId,
      ...settings,
    };
    const { drafts, filteredOutCount } = mapEventsToLmsDrafts(
      parsedEvents,
      fullSettings,
    );
    const summary = summarizeLmsImport(existingTasks, drafts, filteredOutCount);
    const items = [
      ...summary.toAdd.map((draft) => ({ draft, status: 'new' as const })),
      ...summary.toUpdate.map((draft) => ({ draft, status: 'update' as const })),
    ].sort(
      (a, b) =>
        new Date(a.draft.dueDate).getTime() - new Date(b.draft.dueDate).getTime(),
    );
    return { summary, items };
  }, [parsedEvents, targetColumnId, settings, existingTasks]);

  const totalActionable = previewData
    ? previewData.summary.toAdd.length + previewData.summary.toUpdate.length
    : 0;

  function handleSubmit(event: FormEvent): void {
    event.preventDefault();
    if (!previewData || totalActionable === 0 || !targetColumnId) return;

    const drafts = previewData.items.map((item) => item.draft);
    onImport(targetColumnId, drafts, {
      addedCount: previewData.summary.toAdd.length,
      updatedCount: previewData.summary.toUpdate.length,
    });
    onClose();
  }

  return (
    <form className="lms-import-form" onSubmit={handleSubmit} noValidate>
      <div className="modal-body">
        <div className="field-group">
          <label htmlFor={fileInputId} className="sr-only">
            Choose LMS .ics calendar file
          </label>
          <input
            id={fileInputId}
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            className="sr-only"
            onChange={handleFileChange}
          />
          <button
            type="button"
            className={[
              'lms-dropzone',
              isDraggingOver ? 'lms-dropzone--active' : '',
              parsedEvents ? 'lms-dropzone--loaded' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {parsedEvents ? (
              <CheckCircle2
                size={20}
                className="lms-dropzone-icon lms-dropzone-icon--ready"
                aria-hidden="true"
              />
            ) : (
              <FileUp
                size={20}
                className="lms-dropzone-icon"
                aria-hidden="true"
              />
            )}
            <span className="lms-dropzone-title">
              {fileName
                ? `${fileName} (${parsedEvents ? `${parsedEvents.length} events` : 'invalid file'})`
                : 'Drop your .ics calendar file here, or click to browse'}
            </span>
            <span className="lms-dropzone-hint">
              Telkom University LMS (Moodle):{' '}
              <code>Calendar → Export calendar → Export (.ics)</code>
            </span>
          </button>
        </div>

        {parseError ? (
          <div className="lms-error-alert" role="alert">
            <AlertCircle size={16} className="lms-error-icon" aria-hidden="true" />
            <span>{parseError}</span>
          </div>
        ) : null}

        <div className="lms-settings-grid">
          <div className="field-group">
            <label htmlFor={columnFieldId} className="field-label">
              Target column
            </label>
            <select
              id={columnFieldId}
              className="field-select"
              value={targetColumnId}
              onChange={(e) => setTargetColumnId(e.target.value)}
              disabled={columns.length === 0}
            >
              {columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor={horizonFieldId} className="field-label">
              Time window
            </label>
            <select
              id={horizonFieldId}
              className="field-select"
              value={getHorizonSelectValue(settings.horizonDays)}
              onChange={(e) => handleHorizonChange(e.target.value)}
            >
              {HORIZON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <label htmlFor={skipPastId} className="lms-checkbox-row">
            <input
              id={skipPastId}
              type="checkbox"
              checked={settings.skipPastDue}
              onChange={(e) =>
                updateSettings((prev) => ({
                  ...prev,
                  skipPastDue: e.target.checked,
                }))
              }
            />
            <span>Skip past deadlines</span>
          </label>

          <label htmlFor={autoPrioId} className="lms-checkbox-row">
            <input
              id={autoPrioId}
              type="checkbox"
              checked={settings.autoPriority}
              onChange={(e) =>
                updateSettings((prev) => ({
                  ...prev,
                  autoPriority: e.target.checked,
                }))
              }
            />
            <span>Auto-priority by deadline</span>
          </label>

          <div className="lms-threshold-row">
            <label htmlFor={highDaysId} className="lms-threshold-field">
              <span className="lms-threshold-label">High &le;</span>
              <input
                id={highDaysId}
                type="number"
                min={0}
                max={365}
                className="field-input lms-threshold-input tabular-nums"
                value={settings.highPriorityDays}
                disabled={!settings.autoPriority}
                onChange={(e) =>
                  handleThresholdChange('highPriorityDays', e.target.value)
                }
              />
              <span className="lms-threshold-unit">days</span>
            </label>

            <label htmlFor={medDaysId} className="lms-threshold-field">
              <span className="lms-threshold-label">Med &le;</span>
              <input
                id={medDaysId}
                type="number"
                min={0}
                max={365}
                className="field-input lms-threshold-input tabular-nums"
                value={settings.mediumPriorityDays}
                disabled={!settings.autoPriority}
                onChange={(e) =>
                  handleThresholdChange('mediumPriorityDays', e.target.value)
                }
              />
              <span className="lms-threshold-unit">days</span>
            </label>
          </div>
        </div>

        {previewData ? (
          <section className="lms-preview-section" aria-label="Import preview">
            <div className="lms-preview-header">
              <span className="field-label">Preview</span>
              <span className="lms-preview-summary tabular-nums">
                {previewData.summary.toAdd.length} new ·{' '}
                {previewData.summary.toUpdate.length} updates ·{' '}
                {previewData.summary.filteredOutCount} filtered
                {skippedCount > 0 ? ` · ${skippedCount} skipped` : ''}
              </span>
            </div>

            {previewData.items.length > 0 ? (
              <ul className="lms-preview-list">
                {previewData.items.map(({ draft, status }) => {
                  const prio = PRIORITY_META[draft.priority];
                  const courseTag = draft.tags.find(
                    (tag) => tag.toLowerCase() !== 'lms',
                  );
                  return (
                    <li key={draft.externalId} className="lms-preview-item">
                      <div className="lms-preview-item-main">
                        <span className={`priority-badge ${prio.className}`}>
                          <span aria-hidden="true">{prio.symbol}</span>
                          {prio.label}
                        </span>
                        <span className="lms-preview-title">{draft.title}</span>
                      </div>
                      <div className="lms-preview-item-meta">
                        <span className="lms-preview-date tabular-nums">
                          {formatPreviewDueDate(draft.dueDate)}
                        </span>
                        {courseTag ? (
                          <span className="task-tag">#{courseTag}</span>
                        ) : null}
                        <span
                          className={`lms-status-badge ${
                            status === 'new'
                              ? 'lms-status-badge--new'
                              : 'lms-status-badge--update'
                          }`}
                        >
                          {status === 'new' ? 'New' : 'Update'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="lms-preview-empty">
                No tasks match the current time window and past-deadline filter.
              </p>
            )}
          </section>
        ) : null}
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={totalActionable === 0 || !targetColumnId}
        >
          <CalendarPlus size={15} aria-hidden="true" />
          Import {totalActionable} {totalActionable === 1 ? 'task' : 'tasks'}
        </button>
      </div>
    </form>
  );
}

export function LmsImportModal({
  open,
  initialFile,
  columns,
  existingTasks,
  defaultColumnId,
  onClose,
  onImport,
}: LmsImportModalProps) {
  return (
    <Modal open={open} title="Import LMS Calendar (.ics)" onClose={onClose}>
      <LmsImportForm
        initialFile={initialFile}
        columns={columns}
        existingTasks={existingTasks}
        defaultColumnId={defaultColumnId}
        onClose={onClose}
        onImport={onImport}
      />
    </Modal>
  );
}
