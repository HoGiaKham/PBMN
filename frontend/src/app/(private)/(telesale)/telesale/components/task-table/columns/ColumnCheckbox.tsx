import Checkbox from "@/components/common/form/Checkbox"
import React from "react"

interface ColumnCheckboxProps {
  isSelected: boolean
  onToggleSelect: () => void
  disabled?: boolean
}

function ColumnCheckbox({ isSelected, onToggleSelect, disabled = false }: ColumnCheckboxProps) {
  return (
    <td className="px-2 py-2 border-b border-line text-center align-top">
      <Checkbox
        checked={isSelected}
        onChange={() => onToggleSelect()}
        enabled={!disabled}
      />
    </td>
  )
}

export default React.memo(ColumnCheckbox)

