import clsx from "clsx"

type TabButtonProps = {
  active: boolean
  onClick: () => void
  label: string
}

export default function TabButton({ active, onClick, label }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "relative flex items-center px-4 pt-2.5 pb-2 !outline-none rounded-t-lg border-x border-t -mb-px transition duration-150",
        active
          ? "text-slate-900 border-line bg-white"
          : "text-slate-500 border-transparent hover:text-slate-900",
      )}
      aria-current={active ? "page" : undefined}
    >
      <span className="align-middle tracking-tight font-semibold text-[0.825rem]">
        {label}
      </span>
    </button>
  )
}
