export type PageId =
  | 'dashboard'
  | 'books'
  | 'students'
  | 'issue'
  | 'queues'
  | 'return'
  | 'visualizer'
  | 'history';

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  isbn: string;
  publishedYear: number;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  issuedCopies: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  phone: string;
  registeredAt: string;
}

export interface QueueEntry {
  reservationId: string;
  studentId: string;
  studentName: string;
  department: string;
  bookId: string;
  requestedAt: string;
}

export interface QueueDisplayItem extends QueueEntry {
  arrayIndex: number;
  position: number;
  isFront: boolean;
  isRear: boolean;
}

export interface IssuedRecord {
  loanId: string;
  bookId: string;
  bookTitle: string;
  studentId: string;
  studentName: string;
  issuedAt: string;
  dueDate: string;
  autoAllocatedFromQueue?: boolean;
}

export type TransactionType =
  | 'ISSUE'
  | 'RETURN'
  | 'RESERVE'
  | 'AUTO_ALLOCATE'
  | 'DEQUEUE_MANUAL'
  | 'BOOK_ADDED'
  | 'BOOK_UPDATED'
  | 'STUDENT_ADDED';

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  bookId?: string;
  bookTitle?: string;
  studentId?: string;
  studentName?: string;
  timestamp: string;
  details: string;
  queuePosition?: number;
}

export interface QueueOperationLog {
  id: string;
  bookId: string;
  bookTitle: string;
  operation: 'enqueue()' | 'dequeue()' | 'front()' | 'rear()' | 'isEmpty()' | 'displayQueue()';
  result: string;
  queueSizeAfter: number;
  timestamp: string;
}

export interface LibraryState {
  books: Book[];
  students: Student[];
  loans: IssuedRecord[];
  queues: Record<string, QueueEntry[]>;
  transactions: TransactionRecord[];
  operationLogs: QueueOperationLog[];
}

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
