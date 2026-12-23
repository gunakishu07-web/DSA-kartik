import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Layers,
  Pencil,
  RotateCcw,
  Plus,
  UserPlus,
} from 'lucide-react';
import type { TransactionType } from '../types/library';

export function getTransactionMeta(type: TransactionType) {
  switch (type) {
    case 'ISSUE':
      return {
        label: 'Issued',
        colorClass: 'text-[#0369A1]',
        Icon: ArrowUpRight,
      };
    case 'RETURN':
      return {
        label: 'Returned',
        colorClass: 'text-emerald-700',
        Icon: ArrowDownLeft,
      };
    case 'RESERVE':
      return {
        label: 'Reserved (Enqueue)',
        colorClass: 'text-amber-700',
        Icon: Clock,
      };
    case 'AUTO_ALLOCATE':
      return {
        label: 'Auto-Allocated (Dequeue)',
        colorClass: 'text-emerald-700',
        Icon: Layers,
      };
    case 'DEQUEUE_MANUAL':
      return {
        label: 'Dequeued',
        colorClass: 'text-slate-700',
        Icon: RotateCcw,
      };
    case 'BOOK_ADDED':
      return {
        label: 'Book Added',
        colorClass: 'text-[#0B1F3A]',
        Icon: Plus,
      };
    case 'BOOK_UPDATED':
      return {
        label: 'Book Updated',
        colorClass: 'text-slate-600',
        Icon: Pencil,
      };
    case 'STUDENT_ADDED':
      return {
        label: 'Student Registered',
        colorClass: 'text-[#0B1F3A]',
        Icon: UserPlus,
      };
  }
}

export function TransactionTypeText({ type }: { type: TransactionType }) {
  const { label, colorClass, Icon } = getTransactionMeta(type);
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
