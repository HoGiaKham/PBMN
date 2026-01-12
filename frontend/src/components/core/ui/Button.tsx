import { forwardRef } from 'react'

const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  (props, ref) => (
    <button
      ref={ref}
      className="btn"
      {...props}
    />
  )
)

Button.displayName = 'Button'
export default Button
