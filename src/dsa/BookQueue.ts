import type { QueueDisplayItem, QueueEntry } from '../types/library';

export interface EnqueueResult {
  success: boolean;
  error?: string;
  entry?: QueueEntry;
  position: number;
}

/**
 * Manual FIFO (First In, First Out) Queue implemented using a plain JavaScript array.
 * No built-in queue libraries are used.
 *
 * Operations:
 * - enqueue(item)    : Insert at rear end          — O(1) amortized
 * - dequeue()        : Remove from front end (FIFO) — O(n) manual shift
 * - front()          : Inspect element at index 0   — O(1)
 * - rear()           : Inspect element at length-1  — O(1)
 * - isEmpty()        : Check whether length === 0   — O(1)
 * - displayQueue()   : Return ordered FIFO snapshot — O(n)
 */
export class ReservationQueue {
  private items: QueueEntry[];

  constructor(initialItems: QueueEntry[] = []) {
    this.items = initialItems.map((item) => ({ ...item }));
  }

  /**
   * Adds a student reservation at the REAR of the queue.
   * Rejects duplicate active reservations for the same studentId.
   */
  enqueue(entry: QueueEntry): EnqueueResult {
    if (this.containsStudent(entry.studentId)) {
      return {
        success: false,
        error: `${entry.studentName} (${entry.studentId}) is already waiting in this book's reservation queue.`,
        position: this.getPositionByStudentId(entry.studentId),
      };
    }

    const rearIndex = this.items.length;
    this.items[rearIndex] = { ...entry };

    return {
      success: true,
      entry: this.items[rearIndex],
      position: rearIndex + 1,
    };
  }

  /**
   * Removes and returns the student reservation at the FRONT of the queue (index 0).
   * Shifts all remaining elements one position toward index 0 manually to preserve FIFO order.
   */
  dequeue(): QueueEntry | null {
    if (this.isEmpty()) {
      return null;
    }

    const firstElement = this.items[0];
    const nextItems: QueueEntry[] = [];

    for (let i = 1; i < this.items.length; i += 1) {
      nextItems[i - 1] = this.items[i];
    }

    this.items = nextItems;
    return firstElement;
  }

  /**
   * Returns the element at the FRONT (index 0) without removing it.
   */
  front(): QueueEntry | null {
    if (this.isEmpty()) {
      return null;
    }
    return this.items[0];
  }

  /**
   * Returns the element at the REAR (index length - 1) without removing it.
   */
  rear(): QueueEntry | null {
    if (this.isEmpty()) {
      return null;
    }
    return this.items[this.items.length - 1];
  }

  /**
   * Returns true if the queue has zero elements.
   */
  isEmpty(): boolean {
    return this.items.length === 0;
  }

  /**
   * Returns the current number of waiting reservations.
   */
  size(): number {
    return this.items.length;
  }

  /**
   * Returns the ordered queue items annotated with array index, 1-based position,
   * and front/rear pointer flags.
   */
  displayQueue(): QueueDisplayItem[] {
    const result: QueueDisplayItem[] = [];
    const lastIndex = this.items.length - 1;

    for (let i = 0; i < this.items.length; i += 1) {
      result[i] = {
        ...this.items[i],
        arrayIndex: i,
        position: i + 1,
        isFront: i === 0,
        isRear: i === lastIndex,
      };
    }

    return result;
  }

  containsStudent(studentId: string): boolean {
    for (let i = 0; i < this.items.length; i += 1) {
      if (this.items[i].studentId === studentId) {
        return true;
      }
    }
    return false;
  }

  getPositionByStudentId(studentId: string): number {
    for (let i = 0; i < this.items.length; i += 1) {
      if (this.items[i].studentId === studentId) {
        return i + 1;
      }
    }
    return -1;
  }

  /**
   * Removes a deleted student from the queue while keeping the remaining items in FIFO order.
   */
  removeByStudentId(studentId: string): boolean {
    const nextItems: QueueEntry[] = [];
    let removed = false;

    for (let i = 0; i < this.items.length; i += 1) {
      if (this.items[i].studentId === studentId) {
        removed = true;
      } else {
        nextItems[nextItems.length] = this.items[i];
      }
    }

    this.items = nextItems;
    return removed;
  }

  toArray(): QueueEntry[] {
    return this.items.map((item) => ({ ...item }));
  }
}

export const QUEUE_SOURCE_SNIPPET = `class ReservationQueue {
  constructor(initialItems = []) {
    this.items = [...initialItems];
  }

  enqueue(entry) {
    // Reject duplicate active reservations for the same student
    if (this.containsStudent(entry.studentId)) {
      return { success: false, error: "Already in queue" };
    }
    const rearIndex = this.items.length;
    this.items[rearIndex] = entry; // Insert at REAR
    return { success: true, position: rearIndex + 1 };
  }

  dequeue() {
    if (this.isEmpty()) return null;
    const firstElement = this.items[0]; // Remove from FRONT (FIFO)
    const nextItems = [];
    for (let i = 1; i < this.items.length; i++) {
      nextItems[i - 1] = this.items[i];
    }
    this.items = nextItems;
    return firstElement;
  }

  front() {
    return this.isEmpty() ? null : this.items[0];
  }

  rear() {
    return this.isEmpty() ? null : this.items[this.items.length - 1];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  displayQueue() {
    return this.items.map((item, i) => ({
      ...item,
      arrayIndex: i,
      position: i + 1,
      isFront: i === 0,
      isRear: i === this.items.length - 1,
    }));
  }
}`;
