export default function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] w-full flex-col items-center justify-center gap-3 text-slate-500">
      <div
        className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"
        aria-hidden="true"
      />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
