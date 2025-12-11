"use client"

import type { Condition, ConditionGroup } from "@/features/workflow/types"

export function createCondition(): Condition {
  return {
    id: `c-${Date.now()}`,
    field: undefined,
    key: undefined,
    keys: undefined,
    operator: "eq",
    value: "",
  }
}

export function createGroup(): ConditionGroup {
  return {
    id: `g-${Date.now()}`,
    type: "group",
    logic: "AND",
    children: [createCondition()],
  }
}

export function updateChild(
  group: ConditionGroup,
  index: number,
  child: Condition | ConditionGroup,
): ConditionGroup {
  const newChildren = [...group.children]
  newChildren[index] = child
  return { ...group, children: newChildren }
}

export function removeChild(group: ConditionGroup, index: number): ConditionGroup {
  const newChildren = group.children.filter((_, i) => i !== index)
  return { ...group, children: newChildren }
}

export function addCondition(group: ConditionGroup): ConditionGroup {
  return { ...group, children: [...group.children, createCondition()] }
}

export function addGroup(group: ConditionGroup): ConditionGroup {
  return { ...group, children: [...group.children, createGroup()] }
}
