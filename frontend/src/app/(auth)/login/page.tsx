'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { loginSchema, type LoginInput } from '@/features/auth/schemas';
import { login } from '@/features/auth/api';
import { ROUTES } from '@/config/routes';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { showPromise } from '@/lib/toast';
export default function LoginPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const submit = (input: LoginInput) =>
    showPromise(login(input), { loading: 'Signing in…', success: 'Welcome back' }).then(() =>
      router.replace(ROUTES.dashboard),
    );
  const handleFormSubmit = handleSubmit(submit);
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-7 shadow-sm">
        <p className="text-sm font-semibold text-slate-500">Mini Bulk Outreach</p>
        <h1 className="mt-2 text-2xl font-bold">Sign in to your workspace</h1>
        <form
          className="mt-7 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void handleFormSubmit(event);
          }}
        >
          <label className="block text-sm font-medium">
            Email
            <Input
              className="mt-1.5"
              type="email"
              autoComplete="email"
              {...register('email')}
              aria-invalid={Boolean(errors.email)}
            />
          </label>
          {errors.email && <p className="text-sm text-rose-700">{errors.email.message}</p>}
          <label className="block text-sm font-medium">
            Password
            <Input
              className="mt-1.5"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              aria-invalid={Boolean(errors.password)}
            />
          </label>
          {errors.password && <p className="text-sm text-rose-700">{errors.password.message}</p>}
          <Button className="w-full" type="submit" disabled={isSubmitting}>
            Sign in
          </Button>
        </form>
      </section>
    </main>
  );
}
