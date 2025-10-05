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
        "relative flex items-center px-3.5 pt-2 pb-1.5 !outline-none rounded-t-df border-x border-t -mb-px transition duration-150",
        active
          ? "text-slate-700 border-line bg-white"
          : "text-slate-500 border-transparent hover:text-slate-900",
      )}
      aria-current={active ? "page" : undefined}
    >
      <span className="align-middle tracking-[-0.025px] font-semibold text-[0.8rem]">{label}</span>
    </button>
  )
}
