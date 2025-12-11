import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"

type Props = {
  items: AllowedChannelDto[]
  value: string | null
  onChange: (channelId: string) => void
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
  disabled?: boolean // ✅ Thêm prop disabled
}

export default function FacebookPageDropdown({
  items,
  value,
  onChange,
  label,
  placeholder = "Chưa chọn",
  className,
  buttonClassName,
  disabled = false, // ✅ Giá trị mặc định
}: Props) {
  return (
    <DefaultSelectDropdown
      options={items}
      value={value}
      getLabel={(opt) =>
        opt.accountChannel.businessName
          ? `${opt.channel.providerName} • ${opt.accountChannel.businessName}`
          : opt.channel.providerName
      }
      getValue={(opt) => opt.channel.id}
      onChange={(opt) => onChange(opt.channel.id)}
      label={label}
      placeholder={placeholder}
      className={className}
      buttonClassName={buttonClassName}
      closeAfterSelect
      disabled={disabled} // ✅ Truyền xuống dropdown
    />
  )
}
