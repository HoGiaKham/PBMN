import clsx from "clsx"

export const BASE_LABEL_CLASS = "text-[0.825rem] text-slate-900 font-medium leading-normal"

export const BASE_INPUT_CLASS =
  "w-full rounded-sm border px-3 py-2 outline-none transition text-[0.85rem] font-medium text-slate-700 " +
  "custom-placeholder " +
  "disabled:cursor-not-allowed disabled:opacity-80"

export const inputClass = (
  opts: {
    hasError?: boolean
    hasLeft?: boolean
    hasRight?: boolean
    className?: string
  } = {},
) =>
  clsx(
    BASE_INPUT_CLASS,
    opts.hasError
      ? "border-red-500 focus:ring-2 focus:ring-red-200"
      : "border-zinc-300 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200",
    opts.hasLeft && "pl-8",
    opts.hasRight && "pr-8",
    opts.className,
  )

export const containerClass = (extra?: string) => clsx("flex flex-col gap-1", extra)
