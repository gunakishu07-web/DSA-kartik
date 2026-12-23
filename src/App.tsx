import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Book,
  LibraryState,
  PageId,
  QueueEntry,
  QueueOperationLog,
  Student,
  ToastMessage,
  TransactionRecord,
} from './types/library';
import { ReservationQueue } from './dsa/BookQueue';
import { createSeedState } from './data/seedData';
import {
  clearLibraryState,
  generateId,
  loadLibraryState,
  saveLibraryState,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardPage } from './pages/DashboardPage';
import { BooksPage } from './pages/BooksPage';
import { StudentsPage } from './pages/StudentsPage';
import { IssueBookPage } from './pages/IssueBookPage';
import { QueueManagementPage } from './pages/QueueManagementPage';
import { ReturnBookPage } from './pages/ReturnBookPage';
import { QueueVisualizerPage } from './pages/QueueVisualizerPage';
import { HistoryPage } from './pages/HistoryPage';

function makeDueDateIso(daysAhead = 14): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString();
}

export default function App() {
  const [state, setState] = useState<LibraryState>(() => loadLibraryState());
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [selectedBookId, setSelectedBookId] = useState<string>(
    () => state.books[0]?.id ?? 'BK-101'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist every state mutation to localStorage
  useEffect(() => {
    saveLibraryState(state);
  }, [state]);

  const pushToast = useCallback(
    (kind: ToastMessage['kind'], title: string, description?: string) => {
      const id = generateId('TST');
      setToasts((prev) => [{ id, kind, title, description }, ...prev].slice(0, 4));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const totalReservations = useMemo(
    () =>
      Object.values(state.queues).reduce((sum, q) => sum + q.length, 0),
    [state.queues]
  );

  const handleInspectBookQueue = useCallback(
    (bookId: string, destination: 'queues' | 'visualizer') => {
      setSelectedBookId(bookId);
      setActivePage(destination);
    },
    []
  );

  // BOOK CRUD
  const handleAddBook = useCallback(
    (bookInput: Omit<Book, 'availableCopies' | 'issuedCopies'>) => {
      const newBook: Book = {
        ...bookInput,
        availableCopies: bookInput.totalCopies,
        issuedCopies: 0,
      };
      const txn: TransactionRecord = {
        id: generateId('TXN'),
        type: 'BOOK_ADDED',
        bookId: newBook.id,
        bookTitle: newBook.title,
        timestamp: new Date().toISOString(),
        details: `Added ${newBook.totalCopies} copies at ${newBook.shelfLocation}. Dedicated FIFO queue created.`,
      };
      setState((prev) => ({
        ...prev,
        books: [newBook, ...prev.books],
        queues: { ...prev.queues, [newBook.id]: [] },
        transactions: [txn, ...prev.transactions],
      }));
      pushToast('success', 'Book added to catalog', `${newBook.title} (${newBook.id})`);
    },
    [pushToast]
  );

  const handleUpdateBook = useCallback(
    (bookId: string, updates: Omit<Book, 'id' | 'availableCopies' | 'issuedCopies'>) => {
      setState((prev) => {
        const target = prev.books.find((b) => b.id === bookId);
        if (!target) return prev;
        const nextAvailable = updates.totalCopies - target.issuedCopies;
        const updatedBooks = prev.books.map((b) =>
          b.id === bookId ? { ...b, ...updates, availableCopies: nextAvailable } : b
        );
        const txn: TransactionRecord = {
          id: generateId('TXN'),
          type: 'BOOK_UPDATED',
          bookId,
          bookTitle: updates.title,
          timestamp: new Date().toISOString(),
          details: `Updated book record. Total copies: ${updates.totalCopies}, available: ${nextAvailable}.`,
        };
        return {
          ...prev,
          books: updatedBooks,
          loans: prev.loans.map((l) =>
            l.bookId === bookId ? { ...l, bookTitle: updates.title } : l
          ),
          transactions: [txn, ...prev.transactions],
        };
      });
      pushToast('success', 'Book updated', `Changes saved for ${bookId}.`);
    },
    [pushToast]
  );

  const handleDeleteBook = useCallback(
    (bookId: string) => {
      const target = state.books.find((b) => b.id === bookId);
      if (!target) return;
      if (target.issuedCopies > 0) {
        pushToast(
          'error',
          'Cannot delete borrowed book',
          `${target.issuedCopies} copy/copies of "${target.title}" are currently issued. Return them first.`
        );
        return;
      }
      setState((prev) => {
        const nextQueues = { ...prev.queues };
        delete nextQueues[bookId];
        return {
          ...prev,
          books: prev.books.filter((b) => b.id !== bookId),
          queues: nextQueues,
        };
      });
      if (selectedBookId === bookId) {
        const fallback = state.books.find((b) => b.id !== bookId);
        if (fallback) setSelectedBookId(fallback.id);
      }
      pushToast('info', 'Book removed', `Deleted "${target.title}" (${bookId}).`);
    },
    [state.books, selectedBookId, pushToast]
  );

  // STUDENT CRUD
  const handleAddStudent = useCallback(
    (studentInput: Omit<Student, 'registeredAt'>) => {
      const newStudent: Student = {
        ...studentInput,
        registeredAt: new Date().toISOString(),
      };
      const txn: TransactionRecord = {
        id: generateId('TXN'),
        type: 'STUDENT_ADDED',
        studentId: newStudent.id,
        studentName: newStudent.name,
        timestamp: new Date().toISOString(),
        details: `Registered in ${newStudent.department} (${newStudent.year}).`,
      };
      setState((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        transactions: [txn, ...prev.transactions],
      }));
      pushToast('success', 'Student registered', `${newStudent.name} (${newStudent.id})`);
    },
    [pushToast]
  );

  const handleUpdateStudent = useCallback(
    (studentId: string, updates: Omit<Student, 'id' | 'registeredAt'>) => {
      setState((prev) => {
        const nextQueues: LibraryState['queues'] = {};
        for (const [bId, list] of Object.entries(prev.queues)) {
          nextQueues[bId] = list.map((entry) =>
            entry.studentId === studentId
              ? { ...entry, studentName: updates.name, department: updates.department }
              : entry
          );
        }
        return {
          ...prev,
          students: prev.students.map((s) => (s.id === studentId ? { ...s, ...updates } : s)),
          loans: prev.loans.map((l) =>
            l.studentId === studentId ? { ...l, studentName: updates.name } : l
          ),
          queues: nextQueues,
        };
      });
      pushToast('success', 'Student updated', `Saved details for ${updates.name}.`);
    },
    [pushToast]
  );

  const handleDeleteStudent = useCallback(
    (studentId: string) => {
      const activeLoans = state.loans.filter((l) => l.studentId === studentId);
      if (activeLoans.length > 0) {
        pushToast(
          'error',
          'Cannot delete student with active loans',
          `Please return ${activeLoans.length} borrowed book(s) before deleting this record.`
        );
        return;
      }
      const target = state.students.find((s) => s.id === studentId);
      setState((prev) => {
        const nextQueues: LibraryState['queues'] = {};
        for (const [bId, list] of Object.entries(prev.queues)) {
          const queue = new ReservationQueue(list);
          queue.removeByStudentId(studentId);
          nextQueues[bId] = queue.toArray();
        }
        return {
          ...prev,
          students: prev.students.filter((s) => s.id !== studentId),
          queues: nextQueues,
        };
      });
      pushToast(
        'info',
        'Student deleted',
        target ? `Removed ${target.name} and cleared any pending queue reservations.` : 'Student removed.'
      );
    },
    [state.loans, state.students, pushToast]
  );

  // BOOK ISSUE OR AUTOMATIC QUEUE ENQUEUE
  const handleIssueOrReserve = useCallback(
    (studentId: string, bookId: string) => {
      const student = state.students.find((s) => s.id === studentId);
      const book = state.books.find((b) => b.id === bookId);
      if (!student || !book) {
        pushToast('error', 'Selection required', 'Please select a valid student and book.');
        return;
      }

      const alreadyBorrowed = state.loans.some(
        (l) => l.studentId === studentId && l.bookId === bookId
      );
      if (alreadyBorrowed) {
        pushToast(
          'error',
          'Duplicate loan blocked',
          `${student.name} already holds a borrowed copy of "${book.title}".`
        );
        return;
      }

      const nowIso = new Date().toISOString();

      if (book.availableCopies > 0) {
        // Issue directly from shelf
        const newLoan = {
          loanId: generateId('LN'),
          bookId: book.id,
          bookTitle: book.title,
          studentId: student.id,
          studentName: student.name,
          issuedAt: nowIso,
          dueDate: makeDueDateIso(14),
        };
        const txn: TransactionRecord = {
          id: generateId('TXN'),
          type: 'ISSUE',
          bookId: book.id,
          bookTitle: book.title,
          studentId: student.id,
          studentName: student.name,
          timestamp: nowIso,
          details: `Issued copy from shelf. Available copies: ${book.availableCopies} → ${
            book.availableCopies - 1
          }.`,
        };
        setState((prev) => ({
          ...prev,
          books: prev.books.map((b) =>
            b.id === book.id
              ? {
                  ...b,
                  availableCopies: b.availableCopies - 1,
                  issuedCopies: b.issuedCopies + 1,
                }
              : b
          ),
          loans: [newLoan, ...prev.loans],
          transactions: [txn, ...prev.transactions],
        }));
        pushToast('success', 'Book issued', `"${book.title}" issued to ${student.name}.`);
        return;
      }

      // Unavailable → Enqueue into this book's FIFO queue
      const queue = new ReservationQueue(state.queues[book.id] || []);
      const entry: QueueEntry = {
        reservationId: generateId('RSV'),
        studentId: student.id,
        studentName: student.name,
        department: student.department,
        bookId: book.id,
        requestedAt: nowIso,
      };
      const result = queue.enqueue(entry);

      if (!result.success) {
        pushToast('error', 'Duplicate reservation prevented', result.error);
        return;
      }

      const opLog: QueueOperationLog = {
        id: generateId('OP'),
        bookId: book.id,
        bookTitle: book.title,
        operation: 'enqueue()',
        result: `Added ${student.name} (${student.id}) at index [${result.position - 1}] (rear)`,
        queueSizeAfter: queue.size(),
        timestamp: nowIso,
      };

      const txn: TransactionRecord = {
        id: generateId('TXN'),
        type: 'RESERVE',
        bookId: book.id,
        bookTitle: book.title,
        studentId: student.id,
        studentName: student.name,
        timestamp: nowIso,
        details: `Book unavailable (0 copies). Added to rear of reservation queue at Position #${result.position} via enqueue().`,
        queuePosition: result.position,
      };

      setState((prev) => ({
        ...prev,
        queues: { ...prev.queues, [book.id]: queue.toArray() },
        transactions: [txn, ...prev.transactions],
        operationLogs: [opLog, ...prev.operationLogs],
      }));
      pushToast(
        'info',
        `Added to FIFO Queue (#${result.position})`,
        `${student.name} is waiting for "${book.title}" via enqueue().`
      );
    },
    [state.students, state.books, state.loans, state.queues, pushToast]
  );

  // MANUAL ENQUEUE (used by Queue Management & Queue Visualizer)
  const handleManualEnqueue = useCallback(
    (bookId: string, studentId: string): boolean => {
      const book = state.books.find((b) => b.id === bookId);
      const student = state.students.find((s) => s.id === studentId);
      if (!book || !student) return false;

      const nowIso = new Date().toISOString();
      const queue = new ReservationQueue(state.queues[book.id] || []);
      const entry: QueueEntry = {
        reservationId: generateId('RSV'),
        studentId: student.id,
        studentName: student.name,
        department: student.department,
        bookId: book.id,
        requestedAt: nowIso,
      };

      const result = queue.enqueue(entry);
      if (!result.success) {
        pushToast('error', 'Duplicate reservation blocked', result.error);
        return false;
      }

      const opLog: QueueOperationLog = {
        id: generateId('OP'),
        bookId: book.id,
        bookTitle: book.title,
        operation: 'enqueue()',
        result: `Added ${student.name} (${student.id}) at index [${result.position - 1}] (rear)`,
        queueSizeAfter: queue.size(),
        timestamp: nowIso,
      };

      const txn: TransactionRecord = {
        id: generateId('TXN'),
        type: 'RESERVE',
        bookId: book.id,
        bookTitle: book.title,
        studentId: student.id,
        studentName: student.name,
        timestamp: nowIso,
        details: `Manual enqueue() added student at rear Position #${result.position}.`,
        queuePosition: result.position,
      };

      setState((prev) => ({
        ...prev,
        queues: { ...prev.queues, [book.id]: queue.toArray() },
        transactions: [txn, ...prev.transactions],
        operationLogs: [opLog, ...prev.operationLogs],
      }));
      pushToast(
        'success',
        'enqueue() succeeded',
        `${student.name} added at REAR (Position #${result.position}).`
      );
      return true;
    },
    [state.books, state.students, state.queues, pushToast]
  );

  // MANUAL DEQUEUE (used by Queue Management & Queue Visualizer)
  const handleManualDequeue = useCallback(
    (bookId: string): QueueEntry | null => {
      const book = state.books.find((b) => b.id === bookId);
      if (!book) return null;

      const nowIso = new Date().toISOString();
      const queue = new ReservationQueue(state.queues[book.id] || []);
      if (queue.isEmpty()) {
        pushToast('error', 'Queue is empty', 'Nothing to dequeue — isEmpty() returned true.');
        return null;
      }

      const removed = queue.dequeue();
      if (!removed) return null;

      const opLog: QueueOperationLog = {
        id: generateId('OP'),
        bookId: book.id,
        bookTitle: book.title,
        operation: 'dequeue()',
        result: `Removed ${removed.studentName} (${removed.studentId}) from FRONT index [0]`,
        queueSizeAfter: queue.size(),
        timestamp: nowIso,
      };

      const txn: TransactionRecord = {
        id: generateId('TXN'),
        type: 'DEQUEUE_MANUAL',
        bookId: book.id,
        bookTitle: book.title,
        studentId: removed.studentId,
        studentName: removed.studentName,
        timestamp: nowIso,
        details: `Removed front reservation via manual dequeue(). Remaining queue size: ${queue.size()}.`,
      };

      setState((prev) => ({
        ...prev,
        queues: { ...prev.queues, [book.id]: queue.toArray() },
        transactions: [txn, ...prev.transactions],
        operationLogs: [opLog, ...prev.operationLogs],
      }));
      pushToast(
        'info',
        'dequeue() succeeded',
        `Removed ${removed.studentName} from FRONT of ${book.id}'s queue.`
      );
      return removed;
    },
    [state.books, state.queues, pushToast]
  );

  const handleLogQueueInspection = useCallback(
    (
      bookId: string,
      operation: 'front()' | 'rear()' | 'isEmpty()' | 'displayQueue()',
      resultText: string
    ) => {
      const book = state.books.find((b) => b.id === bookId);
      if (!book) return;
      const queue = new ReservationQueue(state.queues[book.id] || []);
      const opLog: QueueOperationLog = {
        id: generateId('OP'),
        bookId: book.id,
        bookTitle: book.title,
        operation,
        result: resultText,
        queueSizeAfter: queue.size(),
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        operationLogs: [opLog, ...prev.operationLogs],
      }));
    },
    [state.books, state.queues]
  );

  // BOOK RETURN WITH AUTOMATIC FIFO QUEUE ALLOCATION
  const handleReturnBook = useCallback(
    (loanId: string) => {
      const loan = state.loans.find((l) => l.loanId === loanId);
      if (!loan) return;
      const book = state.books.find((b) => b.id === loan.bookId);
      if (!book) return;

      const nowIso = new Date().toISOString();
      const queue = new ReservationQueue(state.queues[book.id] || []);
      const remainingLoans = state.loans.filter((l) => l.loanId !== loanId);

      const returnTxn: TransactionRecord = {
        id: generateId('TXN'),
        type: 'RETURN',
        bookId: book.id,
        bookTitle: book.title,
        studentId: loan.studentId,
        studentName: loan.studentName,
        timestamp: nowIso,
        details: queue.isEmpty()
          ? 'Returned copy. Queue isEmpty() returned true; available count incremented by 1.'
          : `Returned copy. Waiting queue has ${queue.size()} student(s) — proceeding to FIFO auto-allocation.`,
      };

      if (!queue.isEmpty()) {
        // Dequeue FIRST waiting student and auto-allocate the returned copy
        const nextStudent = queue.dequeue()!;
        const autoLoan = {
          loanId: generateId('LN'),
          bookId: book.id,
          bookTitle: book.title,
          studentId: nextStudent.studentId,
          studentName: nextStudent.studentName,
          issuedAt: nowIso,
          dueDate: makeDueDateIso(14),
          autoAllocatedFromQueue: true,
        };

        const autoTxn: TransactionRecord = {
          id: generateId('TXN'),
          type: 'AUTO_ALLOCATE',
          bookId: book.id,
          bookTitle: book.title,
          studentId: nextStudent.studentId,
          studentName: nextStudent.studentName,
          timestamp: nowIso,
          details: `Auto-allocated returned copy to FRONT student via dequeue(). Remaining queue size: ${queue.size()}.`,
        };

        const opLog: QueueOperationLog = {
          id: generateId('OP'),
          bookId: book.id,
          bookTitle: book.title,
          operation: 'dequeue()',
          result: `Auto-allocated on return to ${nextStudent.studentName} (${nextStudent.studentId})`,
          queueSizeAfter: queue.size(),
          timestamp: nowIso,
        };

        setState((prev) => ({
          ...prev,
          loans: [autoLoan, ...remainingLoans],
          queues: { ...prev.queues, [book.id]: queue.toArray() },
          transactions: [autoTxn, returnTxn, ...prev.transactions],
          operationLogs: [opLog, ...prev.operationLogs],
        }));

        pushToast(
          'success',
          'Returned & Auto-Allocated via FIFO',
          `"${book.title}" automatically assigned to ${nextStudent.studentName} (front of queue).`
        );
      } else {
        // Queue empty → restore copy to shelf
        const opLog: QueueOperationLog = {
          id: generateId('OP'),
          bookId: book.id,
          bookTitle: book.title,
          operation: 'isEmpty()',
          result: 'true — returned copy restored to shelf',
          queueSizeAfter: 0,
          timestamp: nowIso,
        };

        setState((prev) => ({
          ...prev,
          books: prev.books.map((b) =>
            b.id === book.id
              ? {
                  ...b,
                  availableCopies: b.availableCopies + 1,
                  issuedCopies: Math.max(0, b.issuedCopies - 1),
                }
              : b
          ),
          loans: remainingLoans,
          transactions: [returnTxn, ...prev.transactions],
          operationLogs: [opLog, ...prev.operationLogs],
        }));

        pushToast(
          'success',
          'Book returned to shelf',
          `Queue was empty. Available copies for "${book.title}" increased.`
        );
      }
    },
    [state.loans, state.books, state.queues, pushToast]
  );

  const handleConfirmReset = () => {
    clearLibraryState();
    const fresh = createSeedState();
    setState(fresh);
    setSelectedBookId(fresh.books[0]?.id ?? 'BK-101');
    setResetModalOpen(false);
    pushToast('info', 'Sample data restored', 'Books, students, loans, and FIFO queues have been reset.');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#0F233C] flex">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        totalReservations={totalReservations}
        issuedCount={state.loans.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onResetClick={() => setResetModalOpen(true)}
      />

      <div className="flex-1 lg:pl-[264px] min-w-0 flex flex-col min-h-screen">
        <Header
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActivePage}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              state={state}
              onNavigate={setActivePage}
              onInspectBookQueue={handleInspectBookQueue}
            />
          )}

          {activePage === 'books' && (
            <BooksPage
              state={state}
              onAddBook={handleAddBook}
              onUpdateBook={handleUpdateBook}
              onDeleteBook={handleDeleteBook}
              onInspectBookQueue={handleInspectBookQueue}
            />
          )}

          {activePage === 'students' && (
            <StudentsPage
              state={state}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateStudent}
              onDeleteStudent={handleDeleteStudent}
            />
          )}

          {activePage === 'issue' && (
            <IssueBookPage
              state={state}
              onIssueOrReserve={handleIssueOrReserve}
              onNavigate={setActivePage}
              onInspectBookQueue={handleInspectBookQueue}
            />
          )}

          {activePage === 'queues' && (
            <QueueManagementPage
              state={state}
              selectedBookId={selectedBookId}
              onSelectBookId={setSelectedBookId}
              onManualEnqueue={handleManualEnqueue}
              onManualDequeue={handleManualDequeue}
              onLogQueueInspection={handleLogQueueInspection}
              onOpenVisualizer={(bookId) => handleInspectBookQueue(bookId, 'visualizer')}
            />
          )}

          {activePage === 'return' && (
            <ReturnBookPage
              state={state}
              onReturnBook={handleReturnBook}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'visualizer' && (
            <QueueVisualizerPage
              state={state}
              selectedBookId={selectedBookId}
              onSelectBookId={setSelectedBookId}
              onManualEnqueue={handleManualEnqueue}
              onManualDequeue={handleManualDequeue}
            />
          )}

          {activePage === 'history' && <HistoryPage state={state} />}
        </main>
      </div>

      <ConfirmModal
        open={resetModalOpen}
        title="Reset sample library data?"
        description="This replaces all current changes in localStorage with the original sample books, students, loans, and active FIFO reservation queues."
        confirmLabel="Reset Data"
        destructive
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
