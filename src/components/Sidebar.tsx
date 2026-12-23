import { useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  BookUp,
  ListOrdered,
  BookDown,
  PlaySquare,
  History,
  RotateCcw,
  X,
} from 'lucide-react';
import type { PageId } from '../types/library';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  totalReservations: number;
  issuedCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onResetClick: () => void;
}

const LIBRARIAN_AVATAR = '/src/assets/images/librarian_avatar_1797958644855.jpg';

const NAV_SECTIONS: {
  heading: string;
  items: { id: PageId; label: string; icon: typeof LayoutDashboard; counterKey?: 'queue' | 'issued' }[];
}[] = [
  {
    heading: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Catalog & Members',
    items: [
      { id: 'books', label: 'Book Management', icon: BookOpen },
      { id: 'students', label: 'Student Management', icon: Users },
    ],
  },
  {
    heading: 'Circulation',
    items: [
      { id: 'issue', label: 'Book Issue', icon: BookUp },
      { id: 'return', label: 'Book Return', icon: BookDown, counterKey: 'issued' },
    ],
  },
  {
    heading: 'Queue Structure (FIFO)',
    items: [
      { id: 'queues', label: 'Queue Management', icon: ListOrdered, counterKey: 'queue' },
      { id: 'visualizer', label: 'Queue Visualization', icon: PlaySquare },
      { id: 'history', label: 'Transaction History', icon: History },
    ],
  },
];

export function Sidebar({
  activePage,
  onNavigate,
  totalReservations,
  issuedCount,
  mobileOpen,
  onCloseMobile,
  onResetClick,
}: SidebarProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#071426]/60 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-[#0B1F3A] text-white flex flex-col border-r border-[#17335C] transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Block */}
        <div className="px-5 h-16 flex items-center justify-between border-b border-[#17335C] shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-3 text-left cursor-pointer group min-w-0"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0284C7] flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5 text-white"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                <path d="M8 7h6" />
                <path d="M8 11h8" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold tracking-tight text-white truncate font-[var(--font-display)]">
                Smart Library
              </p>
              <p className="text-[11px] text-[#93C5FD] truncate">FIFO Queue System</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#93C5FD] hover:text-white hover:bg-[#122D52] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto thin-scroll px-3 py-5 space-y-6" aria-label="Primary navigation">
          {NAV_SECTIONS.map((section) => (
            <div key={section.heading}>
              <p className="px-3 mb-2 text-[11px] font-medium text-[#7EA6D1] tracking-wide">
                {section.heading}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  const count =
                    item.counterKey === 'queue'
                      ? totalReservations
                      : item.counterKey === 'issued'
                      ? issuedCount
                      : null;

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#0284C7] text-white'
                            : 'text-[#D6E4F5] hover:bg-[#122D52] hover:text-white'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate whitespace-nowrap">{item.label}</span>
                        </span>
                        {count !== null && count > 0 && (
                          <span
                            className={`text-[11px] font-mono tabular-nums shrink-0 ${
                              isActive ? 'text-[#E0F2FE]' : 'text-[#7DD3FC]'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer Profile & Reset */}
        <div className="p-4 border-t border-[#17335C] space-y-3 shrink-0">
          <div className="flex items-center gap-3">
            {avatarFailed ? (
              <div className="w-9 h-9 rounded-full bg-[#1B3F6E] text-[#BAE6FD] flex items-center justify-center text-xs font-semibold shrink-0">
                DR
              </div>
            ) : (
              <img
                src={LIBRARIAN_AVATAR}
                alt="Dr. Ellen Rogers, Chief Librarian"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-9 h-9 rounded-full object-cover border border-[#2A4E82] shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">Dr. Ellen Rogers</p>
              <p className="text-[11px] text-[#93C5FD] truncate">Head Librarian</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetClick}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#BFDBFE] hover:text-white bg-[#122D52] hover:bg-[#1B3F6E] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Data</span>
          </button>
        </div>
      </aside>
    </>
  );
}
