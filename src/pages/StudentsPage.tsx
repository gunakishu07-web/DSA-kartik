import { useMemo, useState } from 'react';
import { UserPlus, Search, Pencil, Trash2, History, X } from 'lucide-react';
import type { LibraryState, Student } from '../types/library';
import { ConfirmModal } from '../components/ConfirmModal';
import { TransactionTypeText } from '../components/TransactionLabel';
import { formatDateTime, formatShortDate, getInitials } from '../utils/storage';

interface StudentsPageProps {
  state: LibraryState;
  onAddStudent: (student: Omit<Student, 'registeredAt'>) => void;
  onUpdateStudent: (studentId: string, updates: Omit<Student, 'id' | 'registeredAt'>) => void;
  onDeleteStudent: (studentId: string) => void;
}

const DEPARTMENTS = [
  'Computer Science',
  'Information Science',
  'Data Science',
  'Electronics & CS',
  'Artificial Intelligence',
  'Mechanical Engineering',
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const EMPTY_FORM = {
  id: '',
  name: '',
  email: '',
  department: 'Computer Science',
  year: '2nd Year',
  phone: '',
};

export function StudentsPage({
  state,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
}: StudentsPageProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [historyStudent, setHistoryStudent] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter(
      (s) =>
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [state.students, search]);

  const getStudentLoanCount = (studentId: string) =>
    state.loans.filter((l) => l.studentId === studentId).length;

  const getStudentQueueEntries = (studentId: string) => {
    const entries: { bookId: string; bookTitle: string; position: number }[] = [];
    for (const [bookId, list] of Object.entries(state.queues)) {
      const idx = list.findIndex((item) => item.studentId === studentId);
      if (idx !== -1) {
        const book = state.books.find((b) => b.id === bookId);
        entries.push({
          bookId,
          bookTitle: book ? book.title : bookId,
          position: idx + 1,
        });
      }
    }
    return entries;
  };

  const openAddModal = () => {
    const nextIdx = String(state.students.length + 1).padStart(3, '0');
    setEditingStudent(null);
    setForm({
      ...EMPTY_FORM,
      id: `STU-2026-${nextIdx}`,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setForm({
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      year: student.year,
      phone: student.phone,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = form.id.trim().toUpperCase();
    const name = form.name.trim();
    const email = form.email.trim();

    if (!id || !name || !email) {
      setFormError('Student ID, full name, and email are required.');
      return;
    }
    if (!editingStudent && state.students.some((s) => s.id.toUpperCase() === id)) {
      setFormError(`A student with ID ${id} is already registered.`);
      return;
    }

    const payload = {
      name,
      email,
      department: form.department,
      year: form.year,
      phone: form.phone.trim() || '—',
    };

    if (editingStudent) {
      onUpdateStudent(editingStudent.id, payload);
    } else {
      onAddStudent({ id, ...payload });
    }
    setModalOpen(false);
  };

  const studentHistory = useMemo(() => {
    if (!historyStudent) return [];
    return state.transactions.filter((t) => t.studentId === historyStudent.id);
  }, [historyStudent, state.transactions]);

  const studentActiveLoans = useMemo(() => {
    if (!historyStudent) return [];
    return state.loans.filter((l) => l.studentId === historyStudent.id);
  }, [historyStudent, state.loans]);

  return (
    <div className="space-y-6 animate-page-in">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">Student Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Register students, edit contact details, inspect active loans, and view borrowing history.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Student</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student ID, name, or department..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none transition-colors"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Showing <span className="font-semibold text-[#0B1F3A]">{filteredStudents.length}</span> of{' '}
          {state.students.length} students
        </p>
      </div>

      {/* Students Table */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-semibold text-[#0B1F3A]">No students match your search</p>
            <p className="text-sm text-slate-500 mt-1">
              Clear the search filter or register a new student member.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Student</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-right">Borrowed</th>
                  <th className="py-3 px-4 text-right">In Queue</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {filteredStudents.map((student) => {
                  const loans = getStudentLoanCount(student.id);
                  const waiting = getStudentQueueEntries(student.id);

                  return (
                    <tr key={student.id} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className="py-3.5 px-5 min-w-[220px]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#E0F2FE] text-[#0B1F3A] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(student.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B1F3A] truncate">{student.name}</p>
                            <p className="text-xs text-slate-500 truncate">{student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {student.id}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="text-xs font-medium text-slate-700">{student.department}</p>
                        <p className="text-xs text-slate-500">{student.year}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0369A1] font-semibold">
                        {loans}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {waiting.length > 0 ? (
                          <span className="font-semibold text-amber-700">{waiting.length}</span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setHistoryStudent(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0284C7] hover:bg-[#E0F2FE] rounded-lg transition-colors cursor-pointer"
                            title="View Borrowing History"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>History</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="p-1.5 text-slate-500 hover:text-[#0B1F3A] hover:bg-[#EEF4FA] rounded-lg transition-colors cursor-pointer"
                            aria-label={`Edit ${student.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentToDelete(student)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            aria-label={`Delete ${student.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071426]/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal-in bg-white border border-[#DCE6F2] rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-[#0B1F3A]">
                  {editingStudent ? 'Edit Student Details' : 'Register New Student'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Students can borrow available books or join FIFO reservation queues.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Student ID</label>
                <input
                  type="text"
                  value={form.id}
                  disabled={Boolean(editingStudent)}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  placeholder="STU-2026-008"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Nisha Reddy"
                  className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="nisha.reddy@campus.edu"
                  className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                  <select
                    value={form.year}
                    onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                  >
                    {YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 98000 12345"
                  className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EEF2F7]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer"
                >
                  {editingStudent ? 'Save Changes' : 'Register Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Borrowing History Modal */}
      {historyStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071426]/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal-in bg-white border border-[#DCE6F2] rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-5 border-b border-[#DCE6F2] flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0B1F3A]">{historyStudent.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {historyStudent.id} · {historyStudent.department} · {historyStudent.year}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close history"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto thin-scroll space-y-6">
              {/* Active Loans */}
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F3A] mb-2.5">
                  Currently Borrowed ({studentActiveLoans.length})
                </h3>
                {studentActiveLoans.length === 0 ? (
                  <p className="text-xs text-slate-500">No active book loans at this time.</p>
                ) : (
                  <div className="divide-y divide-[#EEF2F7] border-t border-b border-[#EEF2F7]">
                    {studentActiveLoans.map((loan) => (
                      <div key={loan.loanId} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <div>
                          <p className="font-medium text-[#0B1F3A]">{loan.bookTitle}</p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {loan.bookId} · Loan {loan.loanId}
                          </p>
                        </div>
                        <span className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
                          Due {formatShortDate(loan.dueDate)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Queue Positions */}
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F3A] mb-2.5">
                  Active Queue Reservations ({getStudentQueueEntries(historyStudent.id).length})
                </h3>
                {getStudentQueueEntries(historyStudent.id).length === 0 ? (
                  <p className="text-xs text-slate-500">Not waiting in any reservation queue.</p>
                ) : (
                  <div className="divide-y divide-[#EEF2F7] border-t border-b border-[#EEF2F7]">
                    {getStudentQueueEntries(historyStudent.id).map((entry) => (
                      <div key={entry.bookId} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <div>
                          <p className="font-medium text-[#0B1F3A]">{entry.bookTitle}</p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">{entry.bookId}</p>
                        </div>
                        <span className="text-xs font-semibold text-amber-700 font-mono tabular-nums shrink-0">
                          Queue Position #{entry.position}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Complete Transaction History */}
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F3A] mb-2.5">
                  Borrowing &amp; Reservation Log ({studentHistory.length})
                </h3>
                {studentHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">No recorded transactions yet.</p>
                ) : (
                  <div className="divide-y divide-[#EEF2F7] border-t border-b border-[#EEF2F7]">
                    {studentHistory.map((txn) => (
                      <div key={txn.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <TransactionTypeText type={txn.type} />
                          <p className="text-sm font-medium text-[#0B1F3A] mt-0.5">
                            {txn.bookTitle || txn.details}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{txn.details}</p>
                        </div>
                        <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                          {formatDateTime(txn.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(studentToDelete)}
        title="Delete student record?"
        description={
          studentToDelete
            ? `Removes ${studentToDelete.name} (${studentToDelete.id}) and clears any pending reservation queue entries. Students with active loans must return books first.`
            : ''
        }
        confirmLabel="Delete Student"
        destructive
        onCancel={() => setStudentToDelete(null)}
        onConfirm={() => {
          if (studentToDelete) {
            onDeleteStudent(studentToDelete.id);
            setStudentToDelete(null);
          }
        }}
      />
    </div>
  );
}
