import { AlertTriangle, Clock, ShieldAlert } from 'lucide-react';

interface QuotaErrorBoxProps {
  error: string;
}

export function QuotaErrorBox({ error }: QuotaErrorBoxProps) {
  if (!error) return null;

  const lower = error.toLowerCase();
  const isQuota =
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted');
  const isAuth =
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('unauthorized') ||
    lower.includes('permission');

  const Icon = isQuota ? Clock : isAuth ? ShieldAlert : AlertTriangle;
  const title = isQuota
    ? 'Rate Limit Reached'
    : isAuth
      ? 'Access Restricted'
      : 'Unable to Load Latest Data';

  return (
    <div
      role="alert"
      className="flex items-start gap-3.5 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/30 px-4 py-3.5 text-amber-900 dark:text-amber-200 shadow-sm"
    >
      <div className="mt-0.5 rounded-xl bg-amber-100 dark:bg-amber-900/50 p-2 text-amber-700 dark:text-amber-300 shrink-0">
        <Icon size={16} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
          {title}
        </p>
        <p className="text-sm text-amber-900/80 dark:text-amber-200/80 mt-0.5 break-words">
          {isQuota
            ? 'Requests are temporarily throttled. Please wait a moment before trying again.'
            : error}
        </p>
      </div>
    </div>
  );
}
