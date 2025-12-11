"use client"

import type { Condition, ConditionGroup } from "@/features/workflow/types"
import {
  LuGitMerge as GitMerge,
  LuGitPullRequestCreateArrow as GitPullRequestCreateArrow,
} from "react-icons/lu"
import { createCondition, createGroup } from "./condition-utils"
import ConditionGroupComponent from "./ConditionGroup"
import ConditionRow from "./ConditionRow"

export default function ConditionBuilder({
  root,
  onChange,
}: {
  root?: ConditionGroup | Condition
  onChange: (g: ConditionGroup | Condition | undefined) => void
}) {
  return (
    <div className="space-y-4">
      {!root ? (
        <div className="flex justify-center items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(createCondition())}
            className="flex items-center gap-2 justify-center pl-2.5 pr-4 py-1.5 text-[0.8rem] font-semibold bg-blue-100 text-blue-700 rounded-df border hover:bg-blue-200"
          >
            <GitMerge size={16} />
            Thêm điều kiện
          </button>
          <button
            type="button"
            onClick={() => onChange(createGroup())}
            className="flex items-center gap-2 justify-center pl-2.5 pr-4 py-1.5 text-[0.8rem] font-semibold bg-green-100 text-green-700 rounded-df border hover:bg-green-200"
          >
            <GitPullRequestCreateArrow size={16} />
            Thêm nhóm
          </button>
        </div>
      ) : "type" in root && root.type === "group" ? (
        <ConditionGroupComponent
          group={root}
          onChange={onChange as any}
          onRemove={() => onChange(undefined)}
        />
      ) : (
        <ConditionRow
          condition={root as Condition}
          onChange={onChange as any}
          onRemove={() => onChange(undefined)}
        />
      )}
      {/* {root && (
        <div className="mt-10 p-2 border border-line font-medium rounded bg-slate-50 text-xs whitespace-pre-wrap  ">
          {JSON.stringify(root, null, 2)}
        </div>
      )} */}
    </div>
  )
}
