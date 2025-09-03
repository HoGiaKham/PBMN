import clsx from "clsx"

export const BASE_LABEL_CLASS = "text-[0.85rem] text-slate-900 font-semibold"

export const BASE_INPUT_CLASS =
  "w-full rounded-sm border  px-3 py-2 outline-none transition text-[0.825rem] " +
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:blur-[1px]"

export const inputClass = (
  opts: { hasError?: boolean; hasSlots?: boolean; className?: string } = {},
) =>
  clsx(
    BASE_INPUT_CLASS,
    opts.hasError
      ? "border-red-500 focus:ring-2 focus:ring-red-200"
      : "border-zinc-300 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200",
    opts.hasSlots && "pl-9 pr-9",
    opts.className,
  )

export const containerClass = (extra?: string) => clsx("flex flex-col gap-1", extra)
