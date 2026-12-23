import { useMemo, useState } from 'react';
import { Search, Download } from 'lucide-react';
import type { LibraryState, TransactionType } from '../types/library';
import { TransactionTypeText } from '../components/TransactionLabel';
import { formatDateTime } from '../utils/storage';

interface HistoryPageProps {
  state: LibraryState;
}

const FILTER_OPTIONS: { id: 'ALL' | TransactionType; label: string }[] = [
  { id: 'ALL', label: 'All Events' },
  { id: 'ISSUE', label: 'Issues' },
  { id: 'RETURN', label: 'Returns' },
  { id: 'RESERVE', label: 'Reservations' },
  { id: 'AUTO_ALLOCATE', label: 'Auto-Allocations' },
  { id: 'DEQUEUE_MANUAL', label: 'Manual Dequeue' },
];

export function HistoryPage({ state }: HistoryPageProps) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | TransactionType>('ALL');

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((txn) => {
      const matchesType = filterType === 'ALL' || txn.type === filterType;
      const matchesQuery =
        !q ||
        txn.id.toLowerCase().includes(q) ||
        (txn.bookTitle || '').toLowerCase().includes(q) ||
        (txn.bookId || '').toLowerCase().includes(q) ||
        (txn.studentName || '').toLowerCase().includes(q) ||
        (txn.studentId || '').toLowerCase().includes(q) ||
        txn.details.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [state.transactions, search, filterType]);

  const handleExportCsv = () => {
    const headers = ['Transaction ID', 'Type', 'Book ID', 'Book Title', 'Student ID', 'Student Name', 'Details', 'Timestamp'];
    const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredTransactions.map((t) =>
      [
        t.id,
        t.type,
        t.bookId || '',
        t.bookTitle || '',
        t.studentId || '',
        t.studentName || '',
        t.details,
        t.timestamp,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'smart-library-transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">Transaction History</h1>
          <p className="text-sm text-slate-600 mt-1">
            Chronological audit trail of book issues, returns, FIFO queue reservations, and auto-allocations.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredTransactions.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-white hover:bg-[#F0F9FF] border border-[#DCE6F2] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5 text-[#0284C7]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student, book, or transaction ID..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none transition-colors"
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Showing <span className="font-semibold text-[#0B1F3A]">{filteredTransactions.length}</span> of{' '}
            {state.transactions.length} records
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-1">
          {FILTER_OPTIONS.map((opt) => {
            const active = filterType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterType(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#F4F7FB] text-slate-600 hover:bg-[#E0F2FE] hover:text-[#0B1F3A]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-semibold text-[#0B1F3A]">No matching transactions</p>
            <p className="text-sm text-slate-500 mt-1">
              Try changing your filter selection or perform a library issue, return, or queue operation.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Txn ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-5 text-right">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {filteredTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-[#F8FBFF] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {txn.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <TransactionTypeText type={txn.type} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-[#0B1F3A]">{txn.bookTitle || '—'}</p>
                      {txn.bookId && (
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">{txn.bookId}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-slate-800">{txn.studentName || '—'}</p>
                      {txn.studentId && (
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">{txn.studentId}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 min-w-[240px] max-w-md leading-relaxed">
                      {txn.details}
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {formatDateTime(txn.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
