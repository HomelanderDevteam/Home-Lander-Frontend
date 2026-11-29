interface StatusFeedbackProps {
  kind: 'error' | 'success';
  children: string;
}

export function StatusFeedback({ kind, children }: StatusFeedbackProps) {
  return (
    <p
      aria-live='polite'
      className={`rounded-control border px-3.5 py-3 text-sm leading-5 ${
        kind === 'error'
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-green-200 bg-green-50 text-green-900'
      }`}
      role={kind === 'error' ? 'alert' : 'status'}
    >
      {children}
    </p>
  );
}
