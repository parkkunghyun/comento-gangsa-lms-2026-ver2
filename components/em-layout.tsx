'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import EMScheduleChat from '@/components/em-schedule-chat';
import AppShell, { AppLoading, NavItem } from '@/components/app-shell';

interface User {
  role: string;
  user: {
    name: string;
    email: string;
  };
}

const menuItems: NavItem[] = [
  { href: '/em', label: '대시보드', icon: 'home' },
  { href: '/em/schedule', label: '강사 일정확인', icon: 'calendar' },
  { href: '/em/instructor-schedule-edit', label: '강사 일정 수정하기', icon: 'calendar-edit' },
  { href: '/em/instructors', label: '강사 현황', icon: 'users' },
  { href: '/em/settlement', label: '강사 정산 금액', icon: 'wallet' },
  { href: '/em/change-credentials', label: 'id/pw변경', icon: 'key' },
];

export default function EMLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.error || data.role !== 'EM') {
          router.push('/login');
        } else {
          setUser(data);
          setLoading(false);
        }
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  if (loading) return <AppLoading />;

  return (
    <>
      <AppShell
        homeHref="/em"
        roleLabel="강사 ADMIN · EM"
        menuItems={menuItems}
        userName={user?.user.name}
        userEmail={user?.user.email}
        onLogout={handleLogout}
        bareHrefs={['/em']}
      >
        {children}
      </AppShell>
      <EMScheduleChat />
    </>
  );
}
