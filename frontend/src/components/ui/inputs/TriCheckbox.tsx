// ui/TriCheckbox.tsx
import * as React from 'react'
import clsx from 'clsx'
import { Check, Minus } from 'lucide-react'

type TriState = 'checked' | 'indeterminate' | 'unchecked'

type Props = {
  state: TriState
  onToggle: () => void
  label?: React.ReactNode
  disabled?: boolean
  className?: string
  size?: 'sm' | 'md'
}

export const TriCheckbox = React.forwardRef<HTMLInputElement, Props>(
  ({ state, onToggle, label, disabled, className, size = 'md' }, ref) => {
    const innerRef = React.useRef<HTMLInputElement>(null)
    React.useImperativeHandle(ref, () => innerRef.current as HTMLInputElement)

    React.useEffect(() => {
      if (innerRef.current) {
        innerRef.current.indeterminate = state === 'indeterminate'
      }
    }, [state])

    const isChecked = state === 'checked'
    const isIndeterminate = state === 'indeterminate'

    return (
      <label
        className={clsx(
          'relative inline-flex items-center gap-2 select-none',
          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
          className,
        )}
      >
        {/* input phủ toàn label (không dùng sr-only để tránh nhảy layout) */}
        <input
          ref={innerRef}
          type="checkbox"
          className="absolute inset-0 h-full w-full opacity-0 cursor-pointer peer"
          checked={isChecked}
          aria-checked={isIndeterminate ? 'mixed' : isChecked}
          onChange={onToggle}
          disabled={disabled}
          aria-disabled={disabled || undefined}
        />

        {/* Ô tick */}
        <span
          aria-hidden="true"
          className={clsx(
            'relative grid place-items-center rounded-df border transition-all shadow-sm',
            'border-line bg-white',
            // focus ring từ input (peer)
            'peer-focus-visible:ring-2 peer-focus-visible:ring-primary',
            // màu khi checked / indeterminate
            isChecked && 'bg-primary border-primary',
            isIndeterminate && 'bg-primary/90 border-primary',
            size === 'sm' ? 'h-4 w-4' : 'h-5 w-5',
          )}
        >
          {/* ✔ */}
          <Check
            className={clsx(
              'absolute h-3.5 w-3.5 text-white transition-opacity pointer-events-none',
              isChecked ? 'opacity-100' : 'opacity-0',
            )}
            aria-hidden
          />
          {/* – */}
          <Minus
            className={clsx(
              'absolute h-3.5 w-3.5 text-white transition-opacity pointer-events-none',
              isIndeterminate ? 'opacity-100' : 'opacity-0',
            )}
            aria-hidden
          />
        </span>

        {label && <span className="text-sm text-slate-800">{label}</span>}
      </label>
    )
  },
)
TriCheckbox.displayName = 'TriCheckbox'
