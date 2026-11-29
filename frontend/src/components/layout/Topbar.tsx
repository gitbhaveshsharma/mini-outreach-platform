'use client';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/apiClient';
import { API_PATHS, ROUTES } from '@/config/routes';
import { showPromise } from '@/lib/toast';
import { Button } from '@/components/ui/Button';
export function Topbar() {
  const router = useRouter();
  const logout = () =>
    showPromise(api<{ loggedOut: boolean }>(API_PATHS.logout, { method: 'POST' }), {
      loading: 'Signing out…',
      success: 'Signed out',
    }).then(() => router.replace(ROUTES.login));
  return (
    <header className="flex h-16 items-center justify-end border-b border-slate-200 bg-white px-4 sm:px-7">
      <Button variant="ghost" onClick={logout}>
        <LogOut size={16} /> Logout
      </Button>
    </header>
  );
}
