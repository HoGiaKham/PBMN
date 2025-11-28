"use client"

interface GHTKConfigFormProps {
  formData: {
    name: string
    token: string
    clientSource: string
    webhookSecret: string
    priority: number
    isActive: boolean
  }
  onChange: (data: Partial<GHTKConfigFormProps["formData"]>) => void
}

export default function GHTKConfigForm({ formData, onChange }: GHTKConfigFormProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Tên hiển thị *
        </label>
        <input
          required
          value={formData.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Chi nhánh Quận 1"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Token *
        </label>
        <input
          required
          type="password"
          value={formData.token}
          onChange={(e) => onChange({ token: e.target.value })}
          placeholder="ghtk_xxx_xxx"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Client Source
        </label>
        <input
          value={formData.clientSource}
          onChange={(e) => onChange({ clientSource: e.target.value })}
          placeholder="Tùy chọn"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        <p className="text-xs text-gray-400">
          Client Source được GHTK cung cấp để xác định nguồn gốc request.
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Webhook Secret
        </label>
        <input
          type="password"
          value={formData.webhookSecret}
          onChange={(e) => onChange({ webhookSecret: e.target.value })}
          placeholder="Tùy chọn"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Độ ưu tiên
        </label>
        <input
          type="number"
          min="0"
          value={formData.priority}
          onChange={(e) => onChange({ priority: parseInt(e.target.value) || 0 })}
          placeholder="0"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        <p className="text-xs text-gray-400">
          Nếu có nhiều tài khoản cùng provider, hệ thống sẽ ưu tiên tài khoản có priority cao nhất
        </p>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="isActive"
          checked={formData.isActive}
          onChange={(e) => onChange({ isActive: e.target.checked })}
          className="h-4 w-4 rounded border-line text-primary focus:ring-primary"
        />
        <label htmlFor="isActive" className="text-sm text-gray-700">
          Kích hoạt ngay sau khi lưu
        </label>
      </div>
    </div>
  )
}

