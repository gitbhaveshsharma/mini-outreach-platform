'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, BriefcaseBusiness, Inbox, Mail, Menu, Send, Users, X } from 'lucide-react';
import { useState } from 'react';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

const links = [
  { href: ROUTES.dashboard, label: 'Dashboard', icon: BarChart3 },
  { href: ROUTES.mailboxes, label: 'Mailboxes', icon: Mail },
  { href: ROUTES.campaigns, label: 'Campaigns', icon: Send },
  { href: ROUTES.prospects, label: 'Prospects', icon: Users },
  { href: ROUTES.inbox, label: 'Inbox', icon: Inbox },
  { href: ROUTES.jobs, label: 'Jobs', icon: BriefcaseBusiness },
] as const;

export function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menu = (
    <nav className="space-y-1 p-3">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
            path === href || (href === ROUTES.campaigns && path.startsWith('/campaigns'))
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100',
          )}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      <button
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
        className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
      >
        <Menu />
      </button>
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="px-6 py-6 text-lg font-bold">Outreach Console</div>
        {menu}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/30" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 bg-white shadow-xl">
            <div className="flex items-center justify-between px-5 py-5 text-lg font-bold">
              Outreach Console
              <button aria-label="Close navigation" onClick={() => setOpen(false)}>
                <X />
              </button>
            </div>
            {menu}
          </aside>
        </div>
      )}
    </>
  );
}
