export default function ErrorState({
  title = "Something went wrong",
  detail,
  onRetry,
}: {
  title?: string;
  detail?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
      <div className="text-sm font-semibold text-red-200">{title}</div>
      {detail ? <div className="mt-1 text-sm text-red-200/80">{detail}</div> : null}
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-3 rounded-lg bg-red-500/20 px-3 py-2 text-sm font-medium text-red-100 hover:bg-red-500/30"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
