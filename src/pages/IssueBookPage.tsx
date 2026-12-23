import { useState } from 'react';
import { ArrowRight, BookCheck, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { LibraryState, PageId } from '../types/library';
import { ReservationQueue } from '../dsa/BookQueue';

interface IssueBookPageProps {
  state: LibraryState;
  onIssueOrReserve: (studentId: string, bookId: string) => void;
  onNavigate: (page: PageId) => void;
  onInspectBookQueue: (bookId: string, destination: 'queues' | 'visualizer') => void;
}

export function IssueBookPage({
  state,
  onIssueOrReserve,
  onNavigate,
  onInspectBookQueue,
}: IssueBookPageProps) {
  const [studentId, setStudentId] = useState(state.students[0]?.id ?? '');
  const [bookId, setBookId] = useState(state.books[0]?.id ?? '');

  const selectedStudent = state.students.find((s) => s.id === studentId);
  const selectedBook = state.books.find((b) => b.id === bookId);

  const bookQueue = selectedBook
    ? new ReservationQueue(state.queues[selectedBook.id] || [])
    : new ReservationQueue();

  const alreadyBorrowed = Boolean(
    selectedStudent &&
      selectedBook &&
      state.loans.some((l) => l.studentId === selectedStudent.id && l.bookId === selectedBook.id)
  );

  const alreadyQueued = Boolean(
    selectedStudent && selectedBook && bookQueue.containsStudent(selectedStudent.id)
  );

  const queuePosition =
    selectedStudent && selectedBook ? bookQueue.getPositionByStudentId(selectedStudent.id) : -1;

  const isAvailable = (selectedBook?.availableCopies ?? 0) > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !bookId) return;
    onIssueOrReserve(studentId, bookId);
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">Book Issue &amp; Reservation</h1>
        <p className="text-sm text-slate-600 mt-1">
          Issue an available copy immediately, or automatically enqueue the student into the book&apos;s
          FIFO reservation queue if all copies are currently borrowed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Issue Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-5"
        >
          <h2 className="text-base font-semibold text-[#0B1F3A]">Select Student &amp; Book</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="issue-student" className="block text-xs font-medium text-slate-700 mb-1.5">
                Student
              </label>
              <select
                id="issue-student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] focus:border-[#0284C7] focus:bg-white focus:outline-none"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
              {selectedStudent && (
                <p className="text-xs text-slate-500 mt-1.5">
                  {selectedStudent.department} · {selectedStudent.year}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="issue-book" className="block text-xs font-medium text-slate-700 mb-1.5">
                Book
              </label>
              <select
                id="issue-book"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] focus:border-[#0284C7] focus:bg-white focus:outline-none"
              >
                {state.books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} — {b.title} ({b.availableCopies} avail.)
                  </option>
                ))}
              </select>
              {selectedBook && (
                <p className="text-xs text-slate-500 mt-1.5">
                  {selectedBook.author} · {selectedBook.shelfLocation}
                </p>
              )}
            </div>
          </div>

          {/* Live Decision Preview */}
          {selectedBook && selectedStudent && (
            <div
              className={`rounded-xl border p-4 flex items-start gap-3 ${
                alreadyBorrowed || alreadyQueued
                  ? 'bg-rose-50 border-rose-200'
                  : isAvailable
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-[#F0F9FF] border-[#BAE6FD]'
              }`}
            >
              {alreadyBorrowed || alreadyQueued ? (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : isAvailable ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
              )}

              <div className="text-sm leading-relaxed">
                {alreadyBorrowed ? (
                  <>
                    <p className="font-semibold text-rose-800">Already Borrowed</p>
                    <p className="text-xs text-rose-700 mt-0.5">
                      {selectedStudent.name} already holds an active loan for &ldquo;{selectedBook.title}&rdquo;.
                    </p>
                  </>
                ) : alreadyQueued ? (
                  <>
                    <p className="font-semibold text-rose-800">Duplicate Reservation Blocked</p>
                    <p className="text-xs text-rose-700 mt-0.5">
                      {selectedStudent.name} is already waiting at Position #{queuePosition} in this book&apos;s
                      FIFO reservation queue.
                    </p>
                  </>
                ) : isAvailable ? (
                  <>
                    <p className="font-semibold text-emerald-800">Ready to Issue Immediately</p>
                    <p className="text-xs text-emerald-700 mt-0.5">
                      {selectedBook.availableCopies} of {selectedBook.totalCopies} copies are on the shelf.
                      Issuing will create a 14-day loan for {selectedStudent.name}.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-[#0B1F3A]">
                      Unavailable — Automatic Queue Reservation (enqueue)
                    </p>
                    <p className="text-xs text-slate-700 mt-0.5">
                      All {selectedBook.totalCopies} copies are currently issued. Submitting will call{' '}
                      <span className="font-mono text-[#0284C7]">enqueue()</span> and place{' '}
                      {selectedStudent.name} at the REAR (Position #{bookQueue.size() + 1}).
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF2F7]">
            <div className="text-xs text-slate-500">
              Duplicate active reservations are strictly prevented by <span className="font-mono">enqueue()</span>.
            </div>
            <button
              type="submit"
              disabled={!selectedStudent || !selectedBook}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                !isAvailable && !alreadyBorrowed && !alreadyQueued
                  ? 'bg-[#0284C7] hover:bg-[#0369A1]'
                  : 'bg-[#0B1F3A] hover:bg-[#122D52]'
              }`}
            >
              {isAvailable ? (
                <>
                  <BookCheck className="w-4 h-4" />
                  <span>Issue Book Copy</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Add to Reservation Queue</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Book Status Inspector */}
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Selected Book Status</p>
            <h3 className="text-base font-semibold text-[#0B1F3A] mt-1">
              {selectedBook?.title || 'Select a book'}
            </h3>
            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
              {selectedBook?.id}
            </p>
          </div>

          {selectedBook && (
            <div className="grid grid-cols-3 gap-3 py-4 border-y border-[#EEF2F7] text-center">
              <div>
                <p className="text-xs text-slate-500">Total</p>
                <p className="text-xl font-bold text-[#0B1F3A] font-mono tabular-nums mt-0.5">
                  {selectedBook.totalCopies}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Available</p>
                <p
                  className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                    selectedBook.availableCopies > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {selectedBook.availableCopies}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Queue</p>
                <p className="text-xl font-bold text-amber-700 font-mono tabular-nums mt-0.5">
                  {bookQueue.size()}
                </p>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-[#0B1F3A]">Current FIFO Queue</p>
              {selectedBook && (
                <button
                  type="button"
                  onClick={() => onInspectBookQueue(selectedBook.id, 'visualizer')}
                  className="text-xs font-medium text-[#0284C7] hover:text-[#0369A1] cursor-pointer"
                >
                  Visualize
                </button>
              )}
            </div>
            {bookQueue.isEmpty() ? (
              <p className="text-xs text-slate-500 py-3">
                Queue is empty (<span className="font-mono">isEmpty() === true</span>).
              </p>
            ) : (
              <ol className="space-y-2">
                {bookQueue.displayQueue().map((item) => (
                  <li
                    key={item.reservationId}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#F1F5F9] last:border-b-0"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-slate-400 mr-2">[{item.arrayIndex}]</span>
                      <span className="font-medium text-[#0B1F3A]">{item.studentName}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0">
                      {item.isFront ? 'FRONT' : item.isRear ? 'REAR' : `#${item.position}`}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('return')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0B1F3A] bg-[#F4F7FB] hover:bg-[#E0F2FE] rounded-lg transition-colors cursor-pointer"
          >
            <span>Go to Book Returns</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
