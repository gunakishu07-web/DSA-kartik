import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, ListOrdered, X } from 'lucide-react';
import type { Book, LibraryState } from '../types/library';
import { ConfirmModal } from '../components/ConfirmModal';

interface BooksPageProps {
  state: LibraryState;
  onAddBook: (book: Omit<Book, 'availableCopies' | 'issuedCopies'>) => void;
  onUpdateBook: (bookId: string, updates: Omit<Book, 'id' | 'availableCopies' | 'issuedCopies'>) => void;
  onDeleteBook: (bookId: string) => void;
  onInspectBookQueue: (bookId: string, destination: 'queues' | 'visualizer') => void;
}

const CATEGORIES = [
  'All',
  'Algorithms',
  'Data Structures',
  'Systems',
  'Databases',
  'Networks',
  'Software Engineering',
  'Artificial Intelligence',
];

const EMPTY_FORM = {
  id: '',
  title: '',
  author: '',
  category: 'Algorithms',
  isbn: '',
  publishedYear: 2025,
  shelfLocation: '',
  totalCopies: 3,
};

export function BooksPage({
  state,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onInspectBookQueue,
}: BooksPageProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.books.filter((book) => {
      const matchesCategory = selectedCategory === 'All' || book.category === selectedCategory;
      const matchesQuery =
        !q ||
        book.id.toLowerCase().includes(q) ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [state.books, search, selectedCategory]);

  const openAddModal = () => {
    const nextNum = state.books.length + 101;
    setEditingBook(null);
    setForm({
      ...EMPTY_FORM,
      id: `BK-${nextNum}`,
      shelfLocation: 'Rack A-3',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setForm({
      id: book.id,
      title: book.title,
      author: book.author,
      category: book.category,
      isbn: book.isbn,
      publishedYear: book.publishedYear,
      shelfLocation: book.shelfLocation,
      totalCopies: book.totalCopies,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = form.id.trim().toUpperCase();
    const title = form.title.trim();
    const author = form.author.trim();
    const totalCopies = Number(form.totalCopies);
    const publishedYear = Number(form.publishedYear);

    if (!id || !title || !author) {
      setFormError('Book ID, title, and author are required.');
      return;
    }
    if (!Number.isInteger(totalCopies) || totalCopies < 1) {
      setFormError('Total copies must be a whole number of at least 1.');
      return;
    }
    if (editingBook && totalCopies < editingBook.issuedCopies) {
      setFormError(
        `Cannot reduce total copies below ${editingBook.issuedCopies} because ${editingBook.issuedCopies} copies are currently issued.`
      );
      return;
    }
    if (!editingBook && state.books.some((b) => b.id.toUpperCase() === id)) {
      setFormError(`A book with ID ${id} already exists.`);
      return;
    }

    const payload = {
      title,
      author,
      category: form.category,
      isbn: form.isbn.trim() || 'N/A',
      publishedYear: Number.isInteger(publishedYear) && publishedYear > 1900 ? publishedYear : 2025,
      shelfLocation: form.shelfLocation.trim() || 'Rack A-1',
      totalCopies,
    };

    if (editingBook) {
      onUpdateBook(editingBook.id, payload);
    } else {
      onAddBook({ id, ...payload });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-page-in">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">Book Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Add, update, or remove catalog records and monitor available copies and reservation queues.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Book</span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by book ID, title, or author..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none transition-colors"
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Showing <span className="font-semibold text-[#0B1F3A]">{filteredBooks.length}</span> of{' '}
            {state.books.length} books
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#F4F7FB] text-slate-600 hover:bg-[#E0F2FE] hover:text-[#0B1F3A]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl overflow-hidden">
        {filteredBooks.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-semibold text-[#0B1F3A]">No matching books found</p>
            <p className="text-sm text-slate-500 mt-1">
              Try clearing your search query or add a new book to the library catalog.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#DCE6F2] text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Book ID</th>
                  <th className="py-3 px-4">Title &amp; Author</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Available</th>
                  <th className="py-3 px-4 text-right">Issued</th>
                  <th className="py-3 px-4 text-right">Queue</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7] text-sm">
                {filteredBooks.map((book) => {
                  const queueLen = (state.queues[book.id] || []).length;
                  const isAvailable = book.availableCopies > 0;

                  return (
                    <tr key={book.id} className="hover:bg-[#F8FBFF] transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {book.id}
                      </td>
                      <td className="py-3.5 px-4 min-w-[220px]">
                        <p className="font-semibold text-[#0B1F3A]">{book.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {book.author} · {book.shelfLocation}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {book.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {book.totalCopies}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-semibold tabular-nums ${
                          isAvailable ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {book.availableCopies}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0369A1]">
                        {book.issuedCopies}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {queueLen > 0 ? (
                          <button
                            type="button"
                            onClick={() => onInspectBookQueue(book.id, 'queues')}
                            className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-900 font-semibold cursor-pointer"
                            title="Inspect FIFO reservation queue"
                          >
                            <ListOrdered className="w-3.5 h-3.5" />
                            <span>{queueLen}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspectBookQueue(book.id, 'visualizer')}
                            className="p-1.5 text-slate-500 hover:text-[#0284C7] hover:bg-[#E0F2FE] rounded-lg transition-colors cursor-pointer"
                            title="Visualize Queue"
                            aria-label={`Visualize queue for ${book.title}`}
                          >
                            <ListOrdered className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(book)}
                            className="p-1.5 text-slate-500 hover:text-[#0B1F3A] hover:bg-[#EEF4FA] rounded-lg transition-colors cursor-pointer"
                            title="Edit Book"
                            aria-label={`Edit ${book.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookToDelete(book)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Book"
                            aria-label={`Delete ${book.title}`}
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

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071426]/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-modal-title"
        >
          <div className="animate-modal-in bg-white border border-[#DCE6F2] rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto thin-scroll p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 id="book-modal-title" className="text-lg font-semibold text-[#0B1F3A]">
                  {editingBook ? 'Edit Book Record' : 'Add New Book'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingBook
                    ? `Updating details for ${editingBook.id}. Currently issued: ${editingBook.issuedCopies}.`
                    : 'A dedicated FIFO reservation queue will be initialized automatically.'}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Book ID</label>
                  <input
                    type="text"
                    value={form.id}
                    disabled={Boolean(editingBook)}
                    onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                    placeholder="BK-109"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Book Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Compiler Design Principles"
                  className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Author(s)</label>
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                  placeholder="e.g. Alfred V. Aho, Jeffrey D. Ullman"
                  className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total Copies</label>
                  <input
                    type="number"
                    min={editingBook ? Math.max(1, editingBook.issuedCopies) : 1}
                    max={500}
                    value={form.totalCopies}
                    onChange={(e) => setForm((f) => ({ ...f, totalCopies: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                  <input
                    type="number"
                    min={1901}
                    max={2035}
                    value={form.publishedYear}
                    onChange={(e) => setForm((f) => ({ ...f, publishedYear: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Shelf Rack</label>
                  <input
                    type="text"
                    value={form.shelfLocation}
                    onChange={(e) => setForm((f) => ({ ...f, shelfLocation: e.target.value }))}
                    placeholder="Rack A-3"
                    className="w-full px-3 py-2 text-sm bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ISBN</label>
                <input
                  type="text"
                  value={form.isbn}
                  onChange={(e) => setForm((f) => ({ ...f, isbn: e.target.value }))}
                  placeholder="978-0-321-48681-3"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8FBFF] border border-[#DCE6F2] rounded-lg focus:border-[#0284C7] focus:bg-white focus:outline-none"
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
                  {editingBook ? 'Save Changes' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(bookToDelete)}
        title="Delete book from catalog?"
        description={
          bookToDelete
            ? `This will remove "${bookToDelete.title}" (${bookToDelete.id}) and its reservation queue. Books with active student loans must be returned first.`
            : ''
        }
        confirmLabel="Delete Book"
        destructive
        onCancel={() => setBookToDelete(null)}
        onConfirm={() => {
          if (bookToDelete) {
            onDeleteBook(bookToDelete.id);
            setBookToDelete(null);
          }
        }}
      />
    </div>
  );
}
