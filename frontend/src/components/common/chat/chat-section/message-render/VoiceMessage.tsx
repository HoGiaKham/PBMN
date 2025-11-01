"use client"

import { useWavesurfer } from "@wavesurfer/react"
import { LuPause as Pause, LuPlay as Play } from "react-icons/lu"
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

  // Màu sắc cho waveform
  waveColor?: string
  progressColor?: string

  // Màu sắc cho nút theo trạng thái
  playButtonPlayingClassName?: string
}

export default function VoiceMessage({
  url,
  style,
  className,
  playButtonClassName,
  waveformClassName,
  timeClassName,
  waveColor = "#ffffff",
  progressColor = "#15803d",
  playButtonPlayingClassName,
}: VoicePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const { wavesurfer, isPlaying, currentTime } = useWavesurfer({
    container: containerRef,
    url,
    height: 30,
    barWidth: 2,
    barGap: 2,
    barRadius: 50,
    waveColor,
    progressColor,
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
          "flex items-center justify-center w-[30px] h-[30px] rounded-full transition-colors",
          isPlaying ? playButtonPlayingClassName : playButtonClassName,
        )}
      >
        {isPlaying ? <Pause size={15} /> : <Play size={15} />}
      </button>

      {/* Waveform */}
      <div ref={containerRef} className={clsx("flex-1", waveformClassName)} />

      {/* Thời lượng */}
      <div className={clsx("text-[0.8rem] font-semibold text-right", timeClassName)}>
        {formatTime(currentTime)}
      </div>
    </div>
  )
}
