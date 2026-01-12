import { forwardRef } from 'react'

const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  (props, ref) => (
    <input
      ref={ref}
      className="h-10 w-full rounded border px-3 text-sm"
      {...props}
    />
  )
)

Input.displayName = 'Input'
export default Input
