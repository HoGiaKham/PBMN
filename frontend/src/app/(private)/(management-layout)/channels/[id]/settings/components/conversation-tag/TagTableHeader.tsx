interface TagTableHeaderProps {
  allSelected: boolean
  hasItems: boolean
  onToggleAll: () => void
}

export default function TagTableHeader({
  allSelected,
  hasItems,
  onToggleAll,
}: TagTableHeaderProps) {
  return (
    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
      <tr>
        <th className="w-10 px-4 py-2.5 text-left">
          <input
            type="checkbox"
            checked={allSelected && hasItems}
            onChange={onToggleAll}
            className="w-4 h-4 accent-primary cursor-pointer"
          />
        </th>
        <th className="w-14 px-4 py-2.5 text-left text-xs font-semibold text-slate-600">STT</th>
        <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600">Tên thẻ</th>
        <th className="w-28 px-4 py-2.5 text-left text-xs font-semibold text-slate-600">Màu sắc</th>
        <th className="w-20 px-4 py-2.5 text-right text-xs font-semibold text-slate-600">
          Thao tác
        </th>
      </tr>
    </thead>
  )
}
