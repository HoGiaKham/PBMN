import React from "react"

interface ColumnCheckboxProps {
  isSelected: boolean
  onToggleSelect: () => void
  disabled?: boolean
}

function ColumnCheckbox({ isSelected, onToggleSelect, disabled = false }: ColumnCheckboxProps) {
  return (
    <td className="px-2 py-2 border-b border-line text-center align-top">
      <input
        type="checkbox"
        tabIndex={-1}
        checked={isSelected}
        onChange={onToggleSelect}
        disabled={disabled}
        className={disabled ? "cursor-not-allowed" : "cursor-pointer outline-none"}
      />
    </td>
  )
}

export default React.memo(ColumnCheckbox)

