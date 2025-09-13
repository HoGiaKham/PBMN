import clsx from "clsx"

export type PlacementMode = "AUTO" | "MANUAL"

/* ====== Radio mode ====== */
interface PlacementModeProps {
  mode: PlacementMode
  onChange: (m: PlacementMode) => void
  className?: string
}
export default function PlacementModeField({ mode, onChange, className }: PlacementModeProps) {
  return (
    <fieldset className={clsx("grid grid-cols-2", className)}>
      {/* <legend className={clsx(BASE_LABEL_CLASS, "inline-block pb-2")}>Vị trí quảng cáo</legend> */}

      <label className="flex items-start gap-3">
        <input
          type="radio"
          name="placement_mode"
          value="AUTO"
          checked={mode === "AUTO"}
          onChange={() => onChange("AUTO")}
          className="mt-1"
        />
        <div>
          <div className="text-sm font-medium select-none">
            Vị trí quảng cáo Advantage+ (Khuyên dùng)
          </div>
          <p className="text-xs text-zinc-600 select-none">
            Hệ thống tự động phân phối để đạt kết quả tốt nhất.
          </p>
        </div>
      </label>

      <label className="flex items-start gap-3">
        <input
          type="radio"
          name="placement_mode"
          value="MANUAL"
          checked={mode === "MANUAL"}
          onChange={() => onChange("MANUAL")}
          className="mt-1"
        />
        <div>
          <div className="text-sm font-medium select-none">Vị trí quảng cáo thủ công</div>
          <p className="text-xs text-zinc-600 select-none">
            Tự chọn nền tảng và vị trí hiển thị (Feed, Stories, Reels…).
          </p>
        </div>
      </label>
    </fieldset>
  )
}
