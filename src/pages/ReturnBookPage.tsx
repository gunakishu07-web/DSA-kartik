import { useMemo, useState } from 'react';
import { BookDown, Search, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { LibraryState, PageId } from '../types/library';
import { ReservationQueue } from '../dsa/BookQueue';
import { formatShortDate } from '../utils/storage';

interface ReturnBookPageProps {
  state: LibraryState;
  onReturnBook: (loanId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function ReturnBookPage({ state, onReturnBook, onNavigate }: ReturnBookPageProps) {
  const [search, setSearch] = useState('');

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.loans.filter(
      (loan) =>
        !q ||
        loan.loanId.toLowerCase().includes(q) ||
        loan.bookId.toLowerCase().includes(q) ||
        loan.bookTitle.toLowerCase().includes(q) ||
        loan.studentId.toLowerCase().includes(q) ||
        loan.studentName.toLowerCase().includes(q)
    );
  }, [state.loans, search]);

  const loansWithQueueWaiting = state.loans.filter(
    (loan) => (state.queues[loan.bookId] || []).length > 0
  ).length;

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">Book Return</h1>
          <p className="text-sm text-slate-600 mt-1">
            Returning a book checks <span className="font-mono text-[#0284C7]">queue.isEmpty()</span>.
            If a student is waiting, <span className="font-mono text-[#0284C7]">dequeue()</span>{' '}
            immediately allocates the copy to the first student in FIFO order.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('visualizer')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-[#BAE6FD] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Open Queue Visualizer</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#0284C7]" />
        </button>
      </div>

      {/* Info Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Borrowed Copies</p>
            <p className="text-2xl font-bold text-[#0B1F3A] font-mono tabular-nums mt-1">
              {state.loans.length}
            </p>
          </div>
          <BookDown className="w-5 h-5 text-[#0284C7]" />
        </div>
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Loans Triggering Auto-Allocation on Return</p>
            <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums mt-1">
              {loansWithQueueWaiting}
            </p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-amber-600" />
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by loan ID, book title, or student..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none transition-colors"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredLoans.length} active loans shown
        </p>
      </div>

      {/* Active Loans Table */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl overflow-hidden">
        {filteredLoans.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-semibold text-[#0B1F3A]">No active loans to return</p>
            <p className="text-sm text-slate-500 mt-1">
              {search ? 'Try clearing your search filter.' : 'All borrowed books have been returned.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Loan ID</th>
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">Borrowed By</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Outcome on Return (FIFO Check)</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {filteredLoans.map((loan) => {
                  const queue = new ReservationQueue(state.queues[loan.bookId] || []);
                  const nextStudent = queue.front();

                  return (
                    <tr key={loan.loanId} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {loan.loanId}
                      </td>
                      <td className="py-3.5 px-4 min-w-[200px]">
                        <p className="font-semibold text-[#0B1F3A]">{loan.bookTitle}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {loan.bookId}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{loan.studentName}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">{loan.studentId}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(loan.dueDate)}
                      </td>
                      <td className="py-3.5 px-4 min-w-[220px]">
                        {nextStudent ? (
                          <div className="text-xs">
                            <p className="font-semibold text-amber-700">
                              Auto-allocate to {nextStudent.studentName}
                            </p>
                            <p className="text-slate-500 font-mono tabular-nums mt-0.5">
                              front() · dequeue() · {queue.size()} waiting
                            </p>
                          </div>
                        ) : (
                          <div className="text-xs">
                            <p className="font-semibold text-emerald-700">Return copy to shelf</p>
                            <p className="text-slate-500 font-mono mt-0.5">isEmpty() === true</p>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onReturnBook(loan.loanId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <BookDown className="w-3.5 h-3.5" />
                          <span>Return Book</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
