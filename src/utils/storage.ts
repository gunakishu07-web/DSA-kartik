import { createSeedState } from '../data/seedData';
import type { LibraryState } from '../types/library';

const STORAGE_KEY = 'slms_queue_dsa_v1';

export function loadLibraryState(): LibraryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<LibraryState>;
    if (
      !Array.isArray(parsed.books) ||
      !Array.isArray(parsed.students) ||
      !Array.isArray(parsed.loans) ||
      !parsed.queues ||
      typeof parsed.queues !== 'object'
    ) {
      return createSeedState();
    }
    return {
      books: parsed.books,
      students: parsed.students,
      loans: parsed.loans,
      queues: parsed.queues,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      operationLogs: Array.isArray(parsed.operationLogs) ? parsed.operationLogs : [],
    };
  } catch {
    return createSeedState();
  }
}

export function saveLibraryState(state: LibraryState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearLibraryState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateId(prefix: string): string {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${stamp}${suffix}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
