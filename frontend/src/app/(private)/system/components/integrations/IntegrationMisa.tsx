interface Props {
  formValues: any
  updateFormValues: any
}

export default function IntegrationMisa({ formValues, updateFormValues }: Props) {
  return (
    <div className="space-y-2">
      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Tài khoản *
        </label>
        <input
          value={formValues.username}
          onChange={(event) => updateFormValues({ username: event.target.value })}
          placeholder="Nhập token từ nhà cung cấp"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Mật khẩu *
        </label>
        <input
          value={formValues.password}
          onChange={(event) => updateFormValues({ password: event.target.value })}
          placeholder="Nhập token từ nhà cung cấp"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Mã số thuế *
        </label>
        <input
          value={formValues.taxCode}
          onChange={(event) => updateFormValues({ taxCode: event.target.value })}
          placeholder="Nhập token từ nhà cung cấp"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div className="space-y-1.5"></div>
    </div>
  )
}
