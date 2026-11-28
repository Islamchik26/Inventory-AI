/** On/off switch with a visible label. */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 rounded-md text-xs font-medium text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
    >
      <span className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors ${checked ? 'bg-teal-600' : 'bg-slate-300'}`}>
        <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </span>
      {label}
    </button>
  )
}
