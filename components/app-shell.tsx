'use client';

import { usePathname } from 'next/navigation';

export type NavIcon =
  | 'home'
  | 'calendar'
  | 'calendar-edit'
  | 'users'
  | 'wallet'
  | 'key'
  | 'document'
  | 'chat';

export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
}

const ICON_PATHS: Record<NavIcon, string> = {
  home: 'M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z',
  calendar: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  'calendar-edit':
    'M8 7V3m8 4V3M3 10h18M11 21H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v4m-6.5 9.5l5.5-5.5a1.414 1.414 0 00-2-2l-5.5 5.5V21h2z',
  users:
    'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  wallet:
    'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  key: 'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z',
  document:
    'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  chat: 'M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
};

function Icon({ name, className }: { name: NavIcon; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={ICON_PATHS[name]} />
    </svg>
  );
}

export function AppLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f7f7f8]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-black/10 border-t-potens-black rounded-full animate-spin" />
        <p className="text-sm text-potens-body">로딩 중...</p>
      </div>
    </div>
  );
}

interface AppShellProps {
  homeHref: string;
  roleLabel: string;
  menuItems: NavItem[];
  userName?: string;
  userEmail?: string;
  onLogout: () => void;
  /** 자체 카드 레이아웃을 쓰는 페이지: 흰 바탕 카드로 감싸지 않음 */
  bareHrefs?: string[];
  children: React.ReactNode;
}

export default function AppShell({
  homeHref,
  roleLabel,
  menuItems,
  userName,
  userEmail,
  onLogout,
  bareHrefs = [],
  children,
}: AppShellProps) {
  const pathname = usePathname() ?? '';
  const current = menuItems.find((item) => item.href === pathname);
  const bare = bareHrefs.includes(pathname);

  return (
    <div className="min-h-screen bg-[#f7f7f8] flex">
      <aside className="fixed left-0 top-0 z-20 flex h-screen w-60 flex-col border-r border-black/[0.06] bg-white">
        <a href={homeHref} className="flex items-center gap-2.5 px-5 pt-6 pb-5">
          <img src="/logo.svg" alt="Potens" className="h-8 w-auto shrink-0" />
          <div className="min-w-0">
            <span className="potens-brand text-[15px] leading-none">Potens</span>
            <p className="mt-0.5 text-[11px] text-[#8a8a8f]">{roleLabel}</p>
          </div>
        </a>

        <nav className="flex-1 overflow-y-auto px-3">
          <p className="px-3 pb-2 text-[11px] font-medium text-[#9a9aa0]">메뉴</p>
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-colors duration-soft ${
                      isActive
                        ? 'bg-potens-black text-white font-medium shadow-sm'
                        : 'text-[#4a4a4f] hover:bg-black/[0.04] hover:text-potens-black'
                    }`}
                  >
                    <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="m-3 flex items-center gap-2.5 rounded-2xl border border-black/[0.06] bg-[#fafafb] p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-potens-navy text-xs font-semibold text-white">
            {userName?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-potens-black">{userName}</div>
            <div className="truncate text-[11px] text-[#8a8a8f]">{userEmail}</div>
          </div>
          <button
            onClick={onLogout}
            className="rounded-lg p-1.5 text-[#8a8a8f] transition-colors duration-soft hover:bg-black/[0.05] hover:text-potens-black"
            title="로그아웃"
          >
            <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
          </button>
        </div>
      </aside>

      <div className="ml-60 flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-black/[0.05] bg-[#f7f7f8]/80 backdrop-blur-md">
          <div className="flex items-center justify-between px-6 py-4 md:px-8">
            <h1 className="text-[15px] font-semibold tracking-tight text-potens-black">
              {current?.label ?? roleLabel}
            </h1>
            <span className="hidden text-xs text-[#8a8a8f] md:block">{userName}님, 안녕하세요</span>
          </div>
        </header>

        <main className="app-main flex-1 p-4 md:p-6">
          {bare ? (
            children
          ) : (
            <div className="min-h-full rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] md:p-8">
              {children}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
