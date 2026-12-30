'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import AppShell, { AppLoading, NavItem } from '@/components/app-shell';
import InstructorScheduleChat from '@/components/instructor-schedule-chat';

interface User {
  role: string;
  user: {
    name: string;
    email: string;
    mobile?: string;
    fee?: string;
  };
}

const menuItems: NavItem[] = [
  { href: '/instructor', label: '홈', icon: 'home' },
  { href: '/instructor/calendar', label: '캘린더', icon: 'calendar' },
  { href: '/instructor/settlement', label: '정산', icon: 'wallet' },
  { href: '/instructor/expense-report', label: '지출결의서 작성', icon: 'document' },
  { href: '/instructor/feedback', label: '코멘토에 문의하기', icon: 'chat' },
  { href: '/instructor/reset-pin', label: '핀코드 재설정', icon: 'key' },
];

export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.error || data.role !== 'INSTRUCTOR') {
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
    <AppShell
      homeHref="/instructor"
      roleLabel="강사 ADMIN · 강사"
      menuItems={menuItems}
      userName={user?.user.name}
      userEmail={user?.user.email}
      onLogout={handleLogout}
      bareHrefs={['/instructor', '/instructor/settlement']}
    >
      {children}
      <InstructorScheduleChat />
    </AppShell>
  );
}
