"use client"

import { useState, useRef, useEffect } from "react"
import { Condition, ConditionGroup } from "../types"
import ConditionRow from "./ConditionRow"
import { Plus } from "lucide-react"

export default function ConditionGroupComponent({
  group,
  onChange,
  onRemove,
}: {
  group: ConditionGroup
  onChange: (g: ConditionGroup) => void
  onRemove?: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Click outside để tắt menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const updateChild = (index: number, child: Condition | ConditionGroup) => {
    const newChildren = [...group.children]
    newChildren[index] = child
    onChange({ ...group, children: newChildren })
  }

  const removeChild = (index: number) => {
    const newChildren = group.children.filter((_, i) => i !== index)
    onChange({ ...group, children: newChildren })
  }

  const addCondition = () => {
    const newCondition: Condition = {
      id: `c-${Date.now()}`,
      field: "",
      operator: "eq",
      value: "",
    }
    onChange({ ...group, children: [...group.children, newCondition] })
    setMenuOpen(false)
  }

  const addGroup = () => {
    const newGroup: ConditionGroup = {
      id: `g-${Date.now()}`,
      type: "group",
      logic: "AND",
      children: [
        {
          id: `c-${Date.now()}`,
          field: "",
          operator: "eq",
          value: "",
        },
      ],
    }
    onChange({ ...group, children: [...group.children, newGroup] })
    setMenuOpen(false)
  }

  return (
    <div className="relative pb-4 pt-4 bg-white pr-0">
      {/* Header */}
      <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center z-[2]">
        {/* Nút logic */}
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onChange({ ...group, logic: group.logic === "AND" ? "OR" : "AND" })}
          className="absolute z-[1] top-1/2 left-0 -translate-y-1/2 w-[34px] text-center py-0.5 rounded border border-line text-[10px] font-medium text-slate-600 bg-white hover:bg-slate-100"
        >
          {group.logic}
        </button>

        {/* Thanh dọc */}
        <div className="flex-1 relative left-[17px] w-[20px] border border-r-0 border-line rounded-l-df"></div>

        {/* Toggle menu */}
        <div
          ref={menuRef}
          className="mt-[28px] absolute z-[3] top-1/2 left-[17px] -translate-1/2 flex flex-col items-center justify-center"
        >
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="text-white hover:underline bg-black w-[20px] h-[20px] flex items-center justify-center rounded-full"
          >
            <Plus size={11} />
          </button>

          {menuOpen && (
            <div className="absolute left-1/2 top-full min-w-max mt-1 flex flex-col gap-1 bg-white border border-line rounded shadow px-2 py-1">
              <button onClick={addCondition} className="text-xs text-left text-blue-600 hover:underline">
                + Thêm điều kiện
              </button>
              <button onClick={addGroup} className="text-xs text-left text-green-600 hover:underline">
                + Thêm nhóm
              </button>
              {onRemove && (
                <button onClick={onRemove} className="text-xs text-left text-red-500 hover:underline">
                  Xoá nhóm
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Children */}
      <div className="space-y-5 ml-[34px] pl-4">
        {group.children.map((child: Condition | ConditionGroup, i: number) => (
          <div key={child.id}>
            {"type" in child && child.type === "group" ? (
              <ConditionGroupComponent
                group={child}
                onChange={(newGroup) => updateChild(i, newGroup)}
                onRemove={() => removeChild(i)}
              />
            ) : (
              <ConditionRow
                condition={child as Condition}
                onChange={(newCond) => updateChild(i, newCond)}
                onRemove={() => removeChild(i)}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
