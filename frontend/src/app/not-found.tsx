import Link from 'next/link';
import { ROUTES } from '@/config/routes';
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="text-sm font-semibold text-slate-500">404</p>
        <h1 className="mt-2 text-3xl font-bold">Page not found</h1>
        <Link className="mt-5 inline-block text-sm font-semibold underline" href={ROUTES.dashboard}>
          Return to dashboard
        </Link>
      </div>
    </main>
  );
}
