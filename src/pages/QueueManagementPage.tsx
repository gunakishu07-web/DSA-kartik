import { useState } from 'react';
import {
  ArrowRight,
  Plus,
  Minus,
  Eye,
  HelpCircle,
  List,
  Code2,
  Copy,
  Check,
} from 'lucide-react';
import type { LibraryState, QueueDisplayItem } from '../types/library';
import { QUEUE_SOURCE_SNIPPET, ReservationQueue } from '../dsa/BookQueue';
import { formatDateTime } from '../utils/storage';

interface QueueManagementPageProps {
  state: LibraryState;
  selectedBookId: string;
  onSelectBookId: (bookId: string) => void;
  onManualEnqueue: (bookId: string, studentId: string) => void;
  onManualDequeue: (bookId: string) => void;
  onLogQueueInspection: (
    bookId: string,
    operation: 'front()' | 'rear()' | 'isEmpty()' | 'displayQueue()',
    resultText: string
  ) => void;
  onOpenVisualizer: (bookId: string) => void;
}

export function QueueManagementPage({
  state,
  selectedBookId,
  onSelectBookId,
  onManualEnqueue,
  onManualDequeue,
  onLogQueueInspection,
  onOpenVisualizer,
}: QueueManagementPageProps) {
  const activeBook = state.books.find((b) => b.id === selectedBookId) || state.books[0];
  const [studentId, setStudentId] = useState(state.students[0]?.id ?? '');
  const [lastOutput, setLastOutput] = useState<{ method: string; output: string } | null>(null);
  const [snapshot, setSnapshot] = useState<QueueDisplayItem[] | null>(null);
  const [showCode, setShowCode] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!activeBook) {
    return (
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-12 text-center">
        <p className="text-base font-semibold text-[#0B1F3A]">No books available</p>
        <p className="text-sm text-slate-500 mt-1">Add books first to manage reservation queues.</p>
      </div>
    );
  }

  const queue = new ReservationQueue(state.queues[activeBook.id] || []);
  const items = queue.displayQueue();
  const frontItem = queue.front();
  const rearItem = queue.rear();
  const empty = queue.isEmpty();

  const handleFront = () => {
    const res = queue.front();
    const text = res ? `${res.studentName} (${res.studentId}) at index [0]` : 'null — queue is empty';
    setLastOutput({ method: 'front()', output: text });
    onLogQueueInspection(activeBook.id, 'front()', text);
  };

  const handleRear = () => {
    const res = queue.rear();
    const text = res
      ? `${res.studentName} (${res.studentId}) at index [${queue.size() - 1}]`
      : 'null — queue is empty';
    setLastOutput({ method: 'rear()', output: text });
    onLogQueueInspection(activeBook.id, 'rear()', text);
  };

  const handleIsEmpty = () => {
    const isEmpty = queue.isEmpty();
    const text = isEmpty ? 'true (0 waiting reservations)' : `false (${queue.size()} waiting)`;
    setLastOutput({ method: 'isEmpty()', output: text });
    onLogQueueInspection(activeBook.id, 'isEmpty()', text);
  };

  const handleDisplayQueue = () => {
    const list = queue.displayQueue();
    setSnapshot(list);
    const text =
      list.length === 0
        ? '[] (empty array)'
        : list.map((i) => `[${i.arrayIndex}] ${i.studentName}`).join(' → ');
    setLastOutput({ method: 'displayQueue()', output: text });
    onLogQueueInspection(activeBook.id, 'displayQueue()', text);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(QUEUE_SOURCE_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">Queue Management (FIFO)</h1>
          <p className="text-sm text-slate-600 mt-1">
            Each book maintains its own manual array-based <span className="font-mono text-[#0284C7]">ReservationQueue</span>{' '}
            strictly following First In, First Out.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenVisualizer(activeBook.id)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Open Visual Stage</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Book Queue Selector Strip */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#0B1F3A]">Select Book Queue</p>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {state.books.length} independent queues
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto thin-scroll pb-1">
          {state.books.map((book) => {
            const qLen = (state.queues[book.id] || []).length;
            const active = book.id === activeBook.id;
            return (
              <button
                key={book.id}
                type="button"
                onClick={() => {
                  onSelectBookId(book.id);
                  setLastOutput(null);
                  setSnapshot(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  active
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-[#F8FBFF] text-slate-700 border-[#DCE6F2] hover:border-[#7DD3FC] hover:bg-[#F0F9FF]'
                }`}
              >
                <span className="font-mono">{book.id}</span>
                <span className="max-w-[140px] truncate">{book.title}</span>
                <span
                  className={`font-mono tabular-nums ${
                    active ? 'text-[#7DD3FC]' : qLen > 0 ? 'text-amber-700 font-semibold' : 'text-slate-400'
                  }`}
                >
                  ({qLen})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Queue Pointers KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Queue Size</p>
          <p className="text-2xl font-bold text-[#0B1F3A] font-mono tabular-nums mt-1">
            {queue.size()}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeBook.availableCopies} shelf copy available
          </p>
        </div>

        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 font-mono">front() · Index [0]</p>
          <p className="text-lg font-semibold text-emerald-700 mt-1 truncate">
            {frontItem ? frontItem.studentName : 'null'}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 truncate">
            {frontItem ? frontItem.studentId : 'No student waiting'}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 font-mono">
            rear() · Index [{queue.size() > 0 ? queue.size() - 1 : '-'}]
          </p>
          <p className="text-lg font-semibold text-[#0284C7] mt-1 truncate">
            {rearItem ? rearItem.studentName : 'null'}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 truncate">
            {rearItem ? rearItem.studentId : 'No student waiting'}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 font-mono">isEmpty()</p>
          <p className={`text-2xl font-bold font-mono mt-1 ${empty ? 'text-slate-600' : 'text-[#0B1F3A]'}`}>
            {empty ? 'true' : 'false'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {empty ? 'No pending reservations' : 'FIFO auto-allocation active'}
          </p>
        </div>
      </div>

      {/* Main Split: Operations Console & Array Contents */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Operations Panel */}
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#0B1F3A]">Queue Operations</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Invoke manual array methods directly on <span className="font-mono">{activeBook.id}</span>.
            </p>
          </div>

          <div className="space-y-2.5">
            <label htmlFor="qm-student" className="block text-xs font-medium text-slate-700">
              Student for <span className="font-mono">enqueue()</span>
            </label>
            <select
              id="qm-student"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] focus:border-[#0284C7] focus:bg-white focus:outline-none"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                if (studentId) onManualEnqueue(activeBook.id, studentId);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="font-mono">enqueue(student)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onManualDequeue(activeBook.id)}
            disabled={empty}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#122D52] rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Minus className="w-4 h-4" />
            <span className="font-mono">dequeue()</span>
          </button>

          <div className="pt-3 border-t border-[#EEF2F7] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleFront}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>front()</span>
            </button>
            <button
              type="button"
              onClick={handleRear}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>rear()</span>
            </button>
            <button
              type="button"
              onClick={handleIsEmpty}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>isEmpty()</span>
            </button>
            <button
              type="button"
              onClick={handleDisplayQueue}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer"
            >
              <List className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>displayQueue()</span>
            </button>
          </div>

          {lastOutput && (
            <div className="rounded-xl bg-[#0B1F3A] text-white p-3.5 text-xs font-mono leading-relaxed">
              <p className="text-[#7DD3FC]">&gt; queue.{lastOutput.method}</p>
              <p className="mt-1 text-slate-100 break-words">{lastOutput.output}</p>
            </div>
          )}
        </div>

        {/* Array Contents Table */}
        <div className="xl:col-span-2 bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                {activeBook.title} — Underlying Array
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Strict FIFO sequence: index <span className="font-mono">[0]</span> is always dequeued first.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              items.length === {items.length}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="py-14 px-4 rounded-xl bg-[#F8FBFF] border border-dashed border-[#CBD5E1] text-center">
              <p className="text-sm font-semibold text-[#0B1F3A]">Queue is currently empty</p>
              <p className="text-xs text-slate-500 mt-1">
                Use <span className="font-mono">enqueue(student)</span> to add the first waiting student at index [0].
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto thin-scroll -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-4">Index</th>
                    <th className="py-2.5 pr-4">Position</th>
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Department</th>
                    <th className="py-2.5 pr-4">Requested</th>
                    <th className="py-2.5 text-right">Pointer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7] text-sm">
                  {items.map((item) => (
                    <tr key={item.reservationId} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0284C7] tabular-nums">
                        [{item.arrayIndex}]
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-700 tabular-nums">
                        #{item.position}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#0B1F3A]">{item.studentName}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">{item.studentId}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.department}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formatDateTime(item.requestedAt)}
                      </td>
                      <td className="py-3 text-right font-mono text-xs font-semibold whitespace-nowrap">
                        {item.isFront && item.isRear ? (
                          <span className="text-[#0284C7]">FRONT &amp; REAR</span>
                        ) : item.isFront ? (
                          <span className="text-emerald-700">FRONT</span>
                        ) : item.isRear ? (
                          <span className="text-[#0284C7]">REAR</span>
                        ) : (
                          <span className="text-slate-400">WAITING</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {snapshot && snapshot.length > 0 && (
            <div className="pt-4 border-t border-[#EEF2F7]">
              <p className="text-xs font-semibold text-[#0B1F3A] mb-2 font-mono">
                displayQueue() Snapshot
              </p>
              <p className="text-xs font-mono text-slate-600 leading-relaxed bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg p-3">
                {snapshot
                  .map(
                    (s) =>
                      `[${s.arrayIndex}] ${s.studentName}${s.isFront ? ' (FRONT)' : ''}${
                        s.isRear ? ' (REAR)' : ''
                      }`
                  )
                  .join('  →  ')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Live Operation Trace & Manual JS Source Code */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#0B1F3A] mb-1">Live Queue Method Log</h2>
          <p className="text-xs text-slate-500 mb-4">
            Every genuine Queue method call triggered by issuing, returning, or inspecting.
          </p>
          <div className="max-h-[340px] overflow-y-auto thin-scroll divide-y divide-[#EEF2F7]">
            {state.operationLogs.slice(0, 20).map((log) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold text-[#0284C7]">
                    {log.bookId}.{log.operation}
                  </p>
                  <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">{log.result}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                    size: {log.queueSizeAfter}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {formatDateTime(log.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0B1F3A] text-white border border-[#17335C] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#17335C] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Code2 className="w-4 h-4 text-[#7DD3FC]" />
              <span>Manual JavaScript Array Queue Implementation</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#BAE6FD] hover:text-white bg-[#122D52] rounded-md transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          {showCode && (
            <pre className="p-5 text-[11.5px] leading-relaxed font-mono text-[#E2E8F0] overflow-x-auto max-h-[340px] thin-scroll">
              <code>{QUEUE_SOURCE_SNIPPET}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
