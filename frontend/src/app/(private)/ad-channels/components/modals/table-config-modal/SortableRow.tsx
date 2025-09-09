import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlignJustify } from "lucide-react";

const SortableRow = ({ id, label, keyLabel }: { id: number; label: string; keyLabel: string }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    willChange: "transform",
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      // GẮN draggable listeners LÊN CẢ DÒNG
      {...attributes}
      {...listeners}
      className="
        w-full flex items-center gap-6 justify-between
        bg-white pl-2 p-2 rounded border border-line text-slate-700
        cursor-grab active:cursor-grabbing select-none
      "
    >
      <div className="flex items-center gap-2 flex-1 truncate">
        {/* icon chỉ để hiển thị, không còn là handle */}
        <span aria-hidden className="min-w-[18px] p-1 text-slate-500">
          <AlignJustify size={14} />
        </span>
        <p className="whitespace-nowrap truncate text-[0.8rem]">{label}</p>
      </div>
    </div>
  )
}

export default SortableRow
