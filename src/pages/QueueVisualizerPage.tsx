import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Eye,
  Play,
  RotateCcw,
  Layers,
} from 'lucide-react';
import type { LibraryState, QueueEntry } from '../types/library';
import { ReservationQueue } from '../dsa/BookQueue';
import { generateId, getInitials } from '../utils/storage';

interface QueueVisualizerPageProps {
  state: LibraryState;
  selectedBookId: string;
  onSelectBookId: (bookId: string) => void;
  onManualEnqueue: (bookId: string, studentId: string) => boolean;
  onManualDequeue: (bookId: string) => QueueEntry | null;
}

type Mode = 'live' | 'sandbox';

export function QueueVisualizerPage({
  state,
  selectedBookId,
  onSelectBookId,
  onManualEnqueue,
  onManualDequeue,
}: QueueVisualizerPageProps) {
  const [mode, setMode] = useState<Mode>('live');
  const [selectedStudentId, setSelectedStudentId] = useState(state.students[0]?.id ?? '');
  const [sandboxQueue, setSandboxQueue] = useState<QueueEntry[]>([]);
  const [enteringId, setEnteringId] = useState<string | null>(null);
  const [exitingItem, setExitingItem] = useState<QueueEntry | null>(null);
  const [peekTarget, setPeekTarget] = useState<'front' | 'rear' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Select a student and click Enqueue to insert at REAR, or Dequeue to remove from FRONT.'
  );
  const [demoRunning, setDemoRunning] = useState(false);
  const demoTimersRef = useRef<number[]>([]);

  const activeBook = state.books.find((b) => b.id === selectedBookId) || state.books[0];

  const queueInstance =
    mode === 'live' && activeBook
      ? new ReservationQueue(state.queues[activeBook.id] || [])
      : new ReservationQueue(sandboxQueue);

  const displayedItems = queueInstance.displayQueue();

  useEffect(() => {
    return () => {
      demoTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const flashPeek = (target: 'front' | 'rear') => {
    setPeekTarget(target);
    window.setTimeout(() => setPeekTarget(null), 500);
  };

  const handleEnqueue = (studentOverrideId?: string) => {
    const targetId = studentOverrideId || selectedStudentId;
    const student = state.students.find((s) => s.id === targetId);
    if (!student) return;

    if (mode === 'live' && activeBook) {
      const ok = onManualEnqueue(activeBook.id, student.id);
      if (ok) {
        setEnteringId(student.id);
        setStatusMessage(
          `enqueue(): ${student.name} entered at REAR (index [${queueInstance.size()}]).`
        );
        window.setTimeout(() => setEnteringId(null), 400);
      } else {
        setStatusMessage(
          `enqueue() blocked: ${student.name} is already waiting in ${activeBook.id}'s queue.`
        );
      }
      return;
    }

    const q = new ReservationQueue(sandboxQueue);
    const entry: QueueEntry = {
      reservationId: generateId('SBX'),
      studentId: student.id,
      studentName: student.name,
      department: student.department,
      bookId: 'DEMO-FIFO',
      requestedAt: new Date().toISOString(),
    };
    const result = q.enqueue(entry);
    if (!result.success) {
      setStatusMessage(result.error || 'Duplicate student prevented by enqueue().');
      return;
    }
    setSandboxQueue(q.toArray());
    setEnteringId(student.id);
    setStatusMessage(
      `enqueue(): ${student.name} joined the REAR at position #${result.position}.`
    );
    window.setTimeout(() => setEnteringId(null), 400);
  };

  const handleDequeue = () => {
    if (queueInstance.isEmpty()) {
      setStatusMessage('dequeue() returned null — isEmpty() is true.');
      return;
    }

    const first = queueInstance.front();
    if (!first) return;

    setExitingItem(first);
    setStatusMessage(
      `dequeue(): Serving ${first.studentName} from FRONT (index [0]) — remaining items shift forward.`
    );

    window.setTimeout(() => {
      if (mode === 'live' && activeBook) {
        onManualDequeue(activeBook.id);
      } else {
        const q = new ReservationQueue(sandboxQueue);
        q.dequeue();
        setSandboxQueue(q.toArray());
      }
      setExitingItem(null);
    }, 300);
  };

  const handlePeekFront = () => {
    const f = queueInstance.front();
    if (f) {
      flashPeek('front');
      setStatusMessage(`front() → ${f.studentName} (${f.studentId}) is next to be served at index [0].`);
    } else {
      setStatusMessage('front() → null (queue is empty).');
    }
  };

  const handlePeekRear = () => {
    const r = queueInstance.rear();
    if (r) {
      flashPeek('rear');
      setStatusMessage(
        `rear() → ${r.studentName} (${r.studentId}) is last in line at index [${queueInstance.size() - 1}].`
      );
    } else {
      setStatusMessage('rear() → null (queue is empty).');
    }
  };

  const handleRunFifoDemo = () => {
    if (demoRunning || state.students.length < 3) return;
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];

    setMode('sandbox');
    setSandboxQueue([]);
    setDemoRunning(true);
    setStatusMessage('Starting automated FIFO demonstration in Sandbox mode...');

    const demoStudents = state.students.slice(0, 3);
    let currentItems: QueueEntry[] = [];

    const pushTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      demoTimersRef.current.push(id);
    };

    demoStudents.forEach((student, idx) => {
      pushTimer(() => {
        const q = new ReservationQueue(currentItems);
        const entry: QueueEntry = {
          reservationId: generateId('DEMO'),
          studentId: student.id,
          studentName: student.name,
          department: student.department,
          bookId: 'DEMO-FIFO',
          requestedAt: new Date().toISOString(),
        };
        q.enqueue(entry);
        currentItems = q.toArray();
        setSandboxQueue(currentItems);
        setEnteringId(student.id);
        setStatusMessage(
          `Step ${idx + 1}: enqueue(${student.name}) → placed at REAR index [${idx}].`
        );
        window.setTimeout(() => setEnteringId(null), 380);
      }, 650 + idx * 1050);
    });

    // Dequeue the first two to demonstrate First In, First Out
    [0, 1].forEach((step) => {
      pushTimer(() => {
        const q = new ReservationQueue(currentItems);
        const front = q.front();
        if (!front) return;
        setExitingItem(front);
        setStatusMessage(
          `Step ${4 + step}: dequeue() → ${front.studentName} leaves FIRST because they entered FIRST.`
        );
        window.setTimeout(() => {
          q.dequeue();
          currentItems = q.toArray();
          setSandboxQueue(currentItems);
          setExitingItem(null);
        }, 300);
      }, 4200 + step * 1250);
    });

    pushTimer(() => {
      setDemoRunning(false);
      setStatusMessage(
        'Demo complete: First two students exited in exact arrival order. One student remains at FRONT [0].'
      );
    }, 6900);
  };

  const handleResetSandbox = () => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
    setDemoRunning(false);
    setSandboxQueue([]);
    setExitingItem(null);
    setStatusMessage('Sandbox queue cleared (isEmpty() === true).');
  };

  return (
    <div className="space-y-6 animate-page-in">
      {/* Header & Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">
            Interactive Queue Visualization
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Watch First In, First Out (FIFO) in motion as students enter at the REAR and exit from the FRONT.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-white border border-[#DCE6F2] rounded-xl self-start">
          <button
            type="button"
            onClick={() => {
              setMode('live');
              setStatusMessage('Connected to live library reservation queues stored in localStorage.');
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'live'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Live Book Queue
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('sandbox');
              setStatusMessage('Sandbox mode active. Experiment freely without modifying book loans.');
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'sandbox'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Demo Sandbox
          </button>
        </div>
      </div>

      {/* Interactive FIFO Stage (Two-Zone Educational Layout) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Main Visual Canvas */}
        <div className="xl:col-span-8 bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col justify-between gap-6">
          {/* Stage Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {mode === 'live' ? `Active Queue · ${activeBook?.id}` : 'FIFO Practice Sandbox'}
              </p>
              <h2 className="text-lg font-semibold text-[#0B1F3A] mt-0.5">
                {mode === 'live' ? activeBook?.title : 'Standalone FIFO Queue Track'}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <span className="text-slate-500">
                Size: <strong className="text-[#0B1F3A]">{queueInstance.size()}</strong>
              </span>
              <span className="text-slate-500">
                Front:{' '}
                <strong className="text-emerald-700">
                  {queueInstance.front() ? '[0]' : 'null'}
                </strong>
              </span>
              <span className="text-slate-500">
                Rear:{' '}
                <strong className="text-[#0284C7]">
                  {queueInstance.rear() ? `[${queueInstance.size() - 1}]` : 'null'}
                </strong>
              </span>
            </div>
          </div>

          {/* Animated FIFO Track */}
          <div className="relative rounded-2xl bg-[#F4F7FB] border border-[#DCE6F2] px-5 py-8 min-h-[250px] flex flex-col justify-center">
            {/* Direction Indicators */}
            <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide mb-5 px-1">
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>DEQUEUE (FRONT · First Out)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#0284C7]">
                <span>ENQUEUE (REAR · Last In)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>

            {displayedItems.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#DCE6F2] flex items-center justify-center text-slate-400 mb-3">
                  <Layers className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-[#0B1F3A]">The queue is empty</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  <span className="font-mono">isEmpty() === true</span>. Use{' '}
                  <strong>Enqueue</strong> or click <strong>Auto-Run FIFO Demo</strong> to watch students
                  line up from the rear.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto thin-scroll pb-2">
                <div className="flex items-center gap-3 min-w-max px-1 py-2">
                  {displayedItems.map((item) => {
                    const isExiting = exitingItem?.reservationId === item.reservationId;
                    const isEntering = enteringId === item.studentId && item.isRear;
                    const isPeeked =
                      (peekTarget === 'front' && item.isFront) ||
                      (peekTarget === 'rear' && item.isRear);

                    return (
                      <div key={item.reservationId} className="flex items-center gap-3">
                        <div
                          className={`relative w-[170px] rounded-xl p-4 border transition-all duration-200 ${
                            item.isFront
                              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-md'
                              : item.isRear
                              ? 'bg-[#E0F2FE] text-[#0B1F3A] border-[#7DD3FC]'
                              : 'bg-white text-[#0B1F3A] border-[#CBD5E1]'
                          } ${isEntering ? 'animate-enqueue' : ''} ${
                            isExiting ? 'animate-dequeue' : ''
                          } ${isPeeked ? 'animate-peek ring-2 ring-[#38BDF8]' : ''}`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono mb-3">
                            <span
                              className={
                                item.isFront ? 'text-[#7DD3FC] font-semibold' : 'text-slate-500'
                              }
                            >
                              [{item.arrayIndex}]
                            </span>
                            <span
                              className={`font-semibold ${
                                item.isFront
                                  ? 'text-emerald-300'
                                  : item.isRear
                                  ? 'text-[#0369A1]'
                                  : 'text-slate-500'
                              }`}
                            >
                              {item.isFront && item.isRear
                                ? 'FRONT / REAR'
                                : item.isFront
                                ? 'FRONT'
                                : item.isRear
                                ? 'REAR'
                                : `Pos #${item.position}`}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                item.isFront
                                  ? 'bg-[#0284C7] text-white'
                                  : 'bg-[#0B1F3A]/10 text-[#0B1F3A]'
                              }`}
                            >
                              {getInitials(item.studentName)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{item.studentName}</p>
                              <p
                                className={`text-[11px] font-mono tabular-nums truncate ${
                                  item.isFront ? 'text-[#BFDBFE]' : 'text-slate-500'
                                }`}
                              >
                                {item.studentId}
                              </p>
                            </div>
                          </div>
                        </div>

                        {!item.isRear && (
                          <ArrowLeft
                            className="w-4 h-4 text-[#0284C7] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Operation Feedback Console */}
          <div className="rounded-xl bg-[#F8FBFF] border border-[#DCE6F2] px-4 py-3 text-xs font-mono text-[#0B1F3A] flex items-center justify-between gap-3">
            <span className="truncate">{statusMessage}</span>
            <span className="text-slate-500 whitespace-nowrap shrink-0">
              FIFO · O(1) Peek
            </span>
          </div>
        </div>

        {/* Control Deck */}
        <div className="xl:col-span-4 bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {mode === 'live' && (
              <div>
                <label htmlFor="viz-book" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Book Queue to Visualize
                </label>
                <select
                  id="viz-book"
                  value={activeBook?.id ?? ''}
                  onChange={(e) => onSelectBookId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] focus:border-[#0284C7] focus:bg-white focus:outline-none"
                >
                  {state.books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.id} — {book.title} ({(state.queues[book.id] || []).length})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="viz-student" className="block text-xs font-medium text-slate-700 mb-1.5">
                Student to Enqueue (REAR)
              </label>
              <select
                id="viz-student"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={demoRunning}
                className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] focus:border-[#0284C7] focus:bg-white focus:outline-none disabled:opacity-60"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleEnqueue()}
                disabled={demoRunning}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Enqueue (Add to Rear)</span>
              </button>
              <button
                type="button"
                onClick={handleDequeue}
                disabled={demoRunning || queueInstance.isEmpty()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122D52] rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
                <span>Dequeue (Remove Front)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EEF2F7]">
              <button
                type="button"
                onClick={handlePeekFront}
                disabled={demoRunning}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>front()</span>
              </button>
              <button
                type="button"
                onClick={handlePeekRear}
                disabled={demoRunning}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>rear()</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#EEF2F7]">
            <button
              type="button"
              onClick={handleRunFifoDemo}
              disabled={demoRunning}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] bg-[#E0F2FE] hover:bg-[#BAE6FD] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-[#0369A1]" />
              <span>{demoRunning ? 'Running FIFO Demo...' : 'Auto-Run FIFO Demo'}</span>
            </button>
            {mode === 'sandbox' && (
              <button
                type="button"
                onClick={handleResetSandbox}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] hover:bg-[#F4F7FB] rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Sandbox Queue</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Concise Reference Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-sm font-semibold text-[#0B1F3A]">1. First In (enqueue)</p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            New requests append to index <span className="font-mono">items.length</span> at the rear.
            Duplicate reservations by the same student are rejected immediately.
          </p>
        </div>
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-sm font-semibold text-[#0B1F3A]">2. First Out (dequeue)</p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            When a copy returns, index <span className="font-mono">[0]</span> is removed and awarded the
            book, and every remaining student shifts one slot forward.
          </p>
        </div>
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5">
          <p className="text-sm font-semibold text-[#0B1F3A]">3. Guaranteed Fairness</p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Zero skipping or starvation: students are served strictly in arrival order, tracked by
            separate per-book queues stored in <span className="font-mono">localStorage</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
