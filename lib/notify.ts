import { toast } from "sonner";

/** Options shared by all notify helpers (Sonner / shadcn-style toasts). */
export type NotifyOptions = {
  description?: string;
  duration?: number;
  /** Pass to collapse duplicate toasts (e.g. double-submit). */
  id?: string | number;
};

/**
 * App-wide Sonner toasts — use this instead of importing `toast` directly so
 * copy, duration defaults, and future theming stay consistent.
 */
export const notify = {
  success(message: string, options?: NotifyOptions) {
    return toast.success(message, options);
  },
  error(message: string, options?: NotifyOptions) {
    return toast.error(message, options);
  },
  info(message: string, options?: NotifyOptions) {
    return toast.info(message, options);
  },
  warning(message: string, options?: NotifyOptions) {
    return toast.warning(message, options);
  },
  /** Wrap an async action with loading → success | error toasts. */
  promise<T>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error: string },
  ) {
    return toast.promise(promise, messages);
  },
};
