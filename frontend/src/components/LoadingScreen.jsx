const LoadingScreen = ({ label = "Memuat…" }) => (
  <div className="flex min-h-screen items-center justify-center bg-surface">
    <div className="flex flex-col items-center gap-3">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-navy-700/20 border-t-navy-700" />
      <p className="text-sm font-medium text-muted-light">{label}</p>
    </div>
  </div>
);

export default LoadingScreen;
