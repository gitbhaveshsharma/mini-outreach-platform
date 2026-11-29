import toast from 'react-hot-toast';
export const showPromise = <T>(
  promise: Promise<T>,
  messages: { loading: string; success: string },
) =>
  toast.promise(promise, {
    loading: messages.loading,
    success: messages.success,
    error: (error: Error) => error.message,
  });
export { toast };
