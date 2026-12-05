export default function Offline() {
  return (
    <div className="fixed inset-0 overflow-auto bg-[#0f56bd] text-paper">
      <main className="mx-auto max-w-xl px-5 py-24">
        <h1 className="text-3xl font-medium tracking-[-0.02em]">You’re offline</h1>
        <p className="mt-4 leading-[1.55] opacity-70">
          This page isn’t saved on your device yet. Reconnect and it’ll be available offline next
          time.
        </p>
      </main>
    </div>
  );
}
