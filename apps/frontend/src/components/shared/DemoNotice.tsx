export default function DemoNotice() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return null

  return (
    <div
      role="note"
      className="max-w-md rounded-md border border-amber-500/40 bg-amber-950/80 px-4 py-3 text-center text-xs leading-relaxed text-amber-100"
    >
      Portfolio demo: use fictitious contact details. The shared demo barber account can view customer details and
      appointments, and appointments can be cancelled.
    </div>
  )
}
