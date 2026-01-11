import { useFormContext } from 'react-hook-form'

type Props = {
  name: string
  label?: string
  children: React.ReactNode
}

export function FieldWrapper({ name, label, children }: Props) {
  const {
    formState: { errors },
  } = useFormContext()

  const error = errors[name]?.message as string | undefined

  return (
    <div className="space-y-1">
      {label && (
        <label className="text-sm font-medium">{label}</label>
      )}

      {children}

      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}
    </div>
  )
}
