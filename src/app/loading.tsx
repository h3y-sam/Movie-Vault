/**
 * Route-level loading UI.
 * Shown instantly while a dynamic page (browse, movies, series, search,
 * detail, watch, ...) is streaming in fresh data from the API/backend.
 */
export default function Loading() {
  return (
    <div className="relative flex min-h-[75vh] w-full flex-col items-center justify-center gap-6 overflow-hidden bg-[var(--sv-bg-primary)]">
      {/* Ambient brand glow */}
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#e11d48]/15 blur-[110px]" />

      <img
        src="/logo/newlogo.png"
        alt="StremioTV"
        className="relative h-14 w-auto animate-pulse object-contain drop-shadow-[0_0_24px_rgba(225,29,72,0.55)] sm:h-16"
      />

      <div className="relative h-1 w-52 overflow-hidden rounded-full bg-white/10">
        <div className="animate-loader-slide h-full w-1/3 rounded-full bg-gradient-to-r from-[#e11d48] via-[#f43f5e] to-[#a855f7]" />
      </div>

      <p className="relative text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">
        Loading today&apos;s catalogue
      </p>
    </div>
  );
}
