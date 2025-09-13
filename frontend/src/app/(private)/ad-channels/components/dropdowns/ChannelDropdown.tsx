import { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import { useMemo } from "react"
import { Option } from "../../../../../components/common/form/dropdown/SelectDropdown"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"

type Props = {
  items: AllowedChannelDto[]
  value: number | null
  onChange: (channelId: number) => void
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
}

export default function ChannelDropdown({
  items,
  value,
  onChange,
  label,
  placeholder = "Chưa chọn",
  className,
  buttonClassName,
}: Props) {
  const options = useMemo<Option<number>[]>(() => {
    return items.map((it) => ({
      value: it.channel.id,
      label: it.accountChannel.businessName
        ? `${it.channel.providerName} • ${it.accountChannel.businessName}`
        : it.channel.providerName,
    }))
  }, [items])

  return (
    <AdvancedSelectDropdown<number>
      options={options}
      value={value}
      onChange={onChange}
      label={label}
      placeholder={placeholder}
      className={className}
      buttonClassName={buttonClassName}
      closeAfterSelect
    />
  )
}
