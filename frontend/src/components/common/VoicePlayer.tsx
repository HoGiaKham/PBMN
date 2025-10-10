"use client"

import { useWavesurfer } from "@wavesurfer/react"
import { Pause, Play } from "lucide-react"
import { useCallback, useEffect, useRef } from "react"
import clsx from "clsx"

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
}

interface VoicePlayerProps {
  url: string
  style?: React.CSSProperties

  // class tổng
  className?: string

  // class cho từng thành phần bên trong
  playButtonClassName?: string
  waveformClassName?: string
  timeClassName?: string
}

export default function VoicePlayer({
  url,
  style,
  className,
  playButtonClassName,
  waveformClassName,
  timeClassName,
}: VoicePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const { wavesurfer, isPlaying, currentTime } = useWavesurfer({
    container: containerRef,
    url,
    height: 30,
    barWidth: 2,
    barGap: 2,
    barRadius: 50,
    waveColor: "#d1d5db", // mặc định — có thể override bằng CSS bên ngoài
    progressColor: "#0A84FF",
    cursorWidth: 0,
    dragToSeek: true,
    interact: true,
  })

  useEffect(() => {
    if (!wavesurfer) return

    const handleError = (e: any) => {
      if (e?.name !== "AbortError") {
        console.error("WaveSurfer error:", e)
      }
    }

    wavesurfer.on("error", handleError)

    return () => {
      wavesurfer.un("error", handleError)
      wavesurfer.destroy()
    }
  }, [wavesurfer])
  
  const onPlayPause = useCallback(() => {
    wavesurfer?.playPause()
  }, [wavesurfer])

  return (
    <div
      className={clsx("flex items-center space-x-4 w-[300px] rounded-full px-2 py-2", className)}
      style={style}
    >
      {/* Nút Play / Pause */}
      <button
        onClick={onPlayPause}
        className={clsx(
          "flex items-center justify-center w-[30px] h-[30px] rounded-full",
          playButtonClassName,
        )}
      >
        {isPlaying ? <Pause size={15} /> : <Play size={15} />}
      </button>

      {/* Waveform */}
      <div ref={containerRef} className={clsx("flex-1", waveformClassName)} />

      {/* Thời lượng */}
      <div className={clsx("text-sm text-right", timeClassName)}>{formatTime(currentTime)}</div>
    </div>
  )
}
