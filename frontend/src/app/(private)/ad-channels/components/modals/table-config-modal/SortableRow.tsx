import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlignJustify, Info } from "lucide-react";

const SortableRow = ({
  id,
  label,
  keyLabel,
}: { id: number; label: string; keyLabel: string }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    willChange: "transform",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      // GẮN draggable listeners LÊN CẢ DÒNG
      {...attributes}
      {...listeners}
      className="
        w-full flex items-center gap-6 justify-between
        bg-white pl-3 p-2 rounded border border-line text-slate-700
        cursor-grab active:cursor-grabbing select-none
      "
    >
      <div className="flex items-center gap-3 flex-1 truncate">
        {/* icon chỉ để hiển thị, không còn là handle */}
        <span aria-hidden className="min-w-[18px] p-1 text-slate-500">
          <AlignJustify size={18} />
        </span>
        <p className="whitespace-nowrap truncate text-[0.8rem]">{label}</p>
      </div>

      {/* Tooltip Tailwind: dưới - canh phải */}
      <div className="relative group flex items-center">
        <Info
          size={14}
          className="min-w-[14px] text-slate-500 group-hover:text-slate-700"
        />
        <span
          className="
            absolute top-full right-0 mt-2
            hidden group-hover:block
            whitespace-nowrap
            rounded bg-black text-white text-xs px-2 py-1
            shadow-lg z-[200]
          "
        >
          {keyLabel}
        </span>
      </div>
    </div>
  );
};

export default SortableRow;
