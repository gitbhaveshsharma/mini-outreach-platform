'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';

export function AuthRedirect() {
  const router = useRouter();
  useEffect(() => {
    const redirect = () => router.replace(ROUTES.login);
    window.addEventListener('api:unauthorized', redirect);
    return () => window.removeEventListener('api:unauthorized', redirect);
  }, [router]);
  return null;
}
