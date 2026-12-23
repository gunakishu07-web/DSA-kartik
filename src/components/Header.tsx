import { Menu, PlaySquare, BookUp } from 'lucide-react';
import type { PageId } from '../types/library';

interface HeaderProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onNavigate: (page: PageId) => void;
}

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  books: 'Book Management',
  students: 'Student Management',
  issue: 'Book Issue',
  queues: 'Queue Management',
  return: 'Book Return',
  visualizer: 'Queue Visualization',
  history: 'Transaction History',
};

export function Header({ activePage, onOpenMobileMenu, onNavigate }: HeaderProps) {
  const title = PAGE_TITLES[activePage];

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DCE6F2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-[#0B1F3A] hover:bg-[#F0F9FF] cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 whitespace-nowrap shrink-0">
            Smart Library
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#0B1F3A] truncate whitespace-nowrap font-[var(--font-display)]">
            {title}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {activePage !== 'visualizer' && (
          <button
            type="button"
            onClick={() => onNavigate('visualizer')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B1F3A] bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-[#BAE6FD] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlaySquare className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>FIFO Visualizer</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('issue')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#122D52] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <BookUp className="w-3.5 h-3.5" />
          <span>Issue Book</span>
        </button>
      </div>
    </header>
  );
}
