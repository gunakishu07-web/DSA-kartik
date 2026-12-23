import { useState } from 'react';
import { ArrowRight, BookOpen, BookCheck, BookUp, Users, ListOrdered } from 'lucide-react';
import type { LibraryState, PageId } from '../types/library';
import { ReservationQueue } from '../dsa/BookQueue';
import { formatDateTime } from '../utils/storage';
import { TransactionTypeText } from '../components/TransactionLabel';

interface DashboardPageProps {
  state: LibraryState;
  onNavigate: (page: PageId) => void;
  onInspectBookQueue: (bookId: string, destination: 'queues' | 'visualizer') => void;
}

const HERO_BANNER = '/src/assets/images/library_hero_banner_1797958646977.jpg';
const FIFO_EMBLEM = '/src/assets/images/dsa_queue_emblem_1797958644952.jpg';

export function DashboardPage({ state, onNavigate, onInspectBookQueue }: DashboardPageProps) {
  const [heroError, setHeroError] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const totalTitles = state.books.length;
  const totalCopies = state.books.reduce((sum, b) => sum + b.totalCopies, 0);
  const availableCopies = state.books.reduce((sum, b) => sum + b.availableCopies, 0);
  const issuedCopies = state.books.reduce((sum, b) => sum + b.issuedCopies, 0);
  const totalStudents = state.students.length;

  const activeQueueSummaries = state.books
    .map((book) => {
      const queue = new ReservationQueue(state.queues[book.id] || []);
      return {
        book,
        size: queue.size(),
        front: queue.front(),
        rear: queue.rear(),
      };
    })
    .filter((item) => item.size > 0)
    .sort((a, b) => b.size - a.size);

  const pendingReservations = activeQueueSummaries.reduce((sum, q) => sum + q.size, 0);
  const recentActivities = state.transactions.slice(0, 7);

  const stats = [
    {
      label: 'Total Books',
      value: totalCopies,
      note: `${totalTitles} unique titles`,
      icon: BookOpen,
      tone: 'text-[#0B1F3A]',
      iconBg: 'bg-[#EEF4FA]',
    },
    {
      label: 'Available Books',
      value: availableCopies,
      note: `${totalCopies > 0 ? Math.round((availableCopies / totalCopies) * 100) : 0}% on shelves`,
      icon: BookCheck,
      tone: 'text-emerald-700',
      iconBg: 'bg-emerald-50',
    },
    {
      label: 'Issued Books',
      value: issuedCopies,
      note: `${state.loans.length} active loans`,
      icon: BookUp,
      tone: 'text-[#0369A1]',
      iconBg: 'bg-[#E0F2FE]',
    },
    {
      label: 'Registered Students',
      value: totalStudents,
      note: 'Active library members',
      icon: Users,
      tone: 'text-[#0B1F3A]',
      iconBg: 'bg-[#EEF4FA]',
    },
    {
      label: 'Pending Reservations',
      value: pendingReservations,
      note: `Across ${activeQueueSummaries.length} FIFO queues`,
      icon: ListOrdered,
      tone: 'text-amber-700',
      iconBg: 'bg-amber-50',
    },
  ];

  return (
    <div className="space-y-6 animate-page-in">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DCE6F2] bg-[#0B1F3A] text-white min-h-[210px] flex items-end">
        {!heroError && (
          <img
            src={HERO_BANNER}
            alt="Sunlit university library with navy bookshelves and glass reading desks"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#071426]/95 via-[#0B1F3A]/85 to-[#0B1F3A]/40"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#7DD3FC] mb-2">
              Data Structures &amp; Applications · First In, First Out
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
              Smart Library Management System
            </h1>
            <p className="text-sm sm:text-[15px] text-[#D6E4F5] mt-2 leading-relaxed max-w-xl">
              Every unavailable book maintains a dedicated FIFO reservation queue. Returned copies
              automatically allocate to the first student waiting at the front of the queue.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('visualizer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0B1F3A] bg-white hover:bg-[#F0F9FF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Explore Queue Visualizer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('return')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Return a Book</span>
            </button>
          </div>
        </div>
      </section>

      {/* 5 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white border border-[#DCE6F2] rounded-xl p-5 flex flex-col justify-between gap-3 hover:border-[#BAE6FD] transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">{stat.label}</span>
                <span className={`w-8 h-8 rounded-lg ${stat.iconBg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-4 h-4 ${stat.tone}`} />
                </span>
              </div>
              <div>
                <p className="text-3xl font-bold tracking-tight text-[#0B1F3A] tabular-nums font-[var(--font-display)]">
                  {stat.value}
                </p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">{stat.note}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Middle Split: Active Queues & FIFO Concept Spotlight */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        <div className="xl:col-span-2 bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-[#0B1F3A]">Active Reservation Queues</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Books with zero shelf copies currently holding students in FIFO order.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('queues')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] cursor-pointer whitespace-nowrap"
            >
              <span>Manage all queues</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeQueueSummaries.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-semibold text-[#0B1F3A]">All reservation queues are empty</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                When an unavailable book is requested on the Book Issue page, students are enqueued automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto thin-scroll -mx-2 px-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-4">Book</th>
                    <th className="py-2.5 pr-4">Front (Next)</th>
                    <th className="py-2.5 pr-4">Rear (Last)</th>
                    <th className="py-2.5 pr-4 text-right">Waiting</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7] text-sm">
                  {activeQueueSummaries.map(({ book, size, front, rear }) => (
                    <tr key={book.id} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#0B1F3A] text-sm">{book.title}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">{book.id}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        {front && (
                          <div>
                            <p className="text-sm font-medium text-[#0B1F3A]">{front.studentName}</p>
                            <p className="text-xs text-emerald-700 font-mono tabular-nums">[0] · {front.studentId}</p>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        {rear && (
                          <div>
                            <p className="text-sm font-medium text-slate-700">{rear.studentName}</p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums">
                              [{size - 1}] · {rear.studentId}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                        {size}
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onInspectBookQueue(book.id, 'visualizer')}
                          className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] cursor-pointer whitespace-nowrap"
                        >
                          Visualize
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* FIFO Emblem Highlight Card */}
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#F8FBFF] border border-[#EEF2F7] mb-4 flex items-center justify-center">
              {!emblemError ? (
                <img
                  src={FIFO_EMBLEM}
                  alt="Isometric illustration of books ordered in a single-file FIFO queue"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex items-center gap-2 text-[#0284C7]">
                  <ListOrdered className="w-8 h-8" />
                  <span className="font-semibold text-sm">FIFO Queue</span>
                </div>
              )}
            </div>
            <h2 className="text-lg font-semibold text-[#0B1F3A]">How FIFO Allocation Works</h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Students join at the <span className="font-mono text-[#0B1F3A]">rear</span> via{' '}
              <span className="font-mono text-[#0284C7]">enqueue()</span>. When a copy returns, the
              system checks <span className="font-mono text-[#0284C7]">isEmpty()</span> and serves the{' '}
              <span className="font-mono text-[#0B1F3A]">front</span> student via{' '}
              <span className="font-mono text-[#0284C7]">dequeue()</span>.
            </p>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('queues')}
              className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122D52] rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center"
            >
              Inspect Queue Code
            </button>
            <button
              type="button"
              onClick={() => onNavigate('issue')}
              className="flex-1 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-[#BAE6FD] rounded-lg transition-colors cursor-pointer whitespace-nowrap text-center"
            >
              Issue / Reserve
            </button>
          </div>
        </div>
      </section>

      {/* Recent Activities */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#0B1F3A]">Recent Activities</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest book issues, returns, queue reservations, and automatic allocations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] cursor-pointer whitespace-nowrap"
          >
            <span>View full history</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto thin-scroll -mx-2 px-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Activity</th>
                <th className="py-2.5 pr-4">Book</th>
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 pr-4">Details</th>
                <th className="py-2.5 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {recentActivities.map((txn) => (
                <tr key={txn.id} className="hover:bg-[#F8FBFF] transition-colors">
                  <td className="py-3 pr-4">
                    <TransactionTypeText type={txn.type} />
                  </td>
                  <td className="py-3 pr-4 text-[#0B1F3A] font-medium whitespace-nowrap">
                    {txn.bookTitle || '—'}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 whitespace-nowrap">
                    {txn.studentName || '—'}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600 max-w-md truncate">
                    {txn.details}
                  </td>
                  <td className="py-3 text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                    {formatDateTime(txn.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
