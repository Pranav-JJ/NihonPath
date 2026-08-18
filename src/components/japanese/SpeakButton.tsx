import { Volume2, VolumeX } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { useTts } from '@/services/providers/use-tts'
import { cn } from '@/lib/utils'

interface SpeakButtonProps extends Omit<ButtonProps, 'onClick' | 'children'> {
  /** Japanese text to pronounce. */
  text: string
  label?: string
}

/**
 * Pronounces Japanese text via the TTS provider. Enabled whenever the browser
 * supports speech and it's turned on in settings — even if no ja-tagged voice was
 * detected (the browser can still use a default ja-JP voice). Only disabled when
 * speech is genuinely unsupported or switched off.
 */
export function SpeakButton({ text, label, className, size = 'icon', variant = 'ghost', ...rest }: SpeakButtonProps) {
  const { canSpeak, hasJapaneseVoice, speaking, speak } = useTts()

  const title = !canSpeak
    ? 'Text-to-speech is off or unsupported in this browser'
    : hasJapaneseVoice
      ? (label ?? 'Play pronunciation')
      : 'Play (no Japanese voice detected — a default voice may be used)'

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={cn(className)}
      disabled={!canSpeak}
      aria-label={label ?? `Play pronunciation of ${text}`}
      title={title}
      onClick={() => speak(text)}
      {...rest}
    >
      {canSpeak ? (
        <Volume2 className={cn(speaking && 'animate-pulse')} />
      ) : (
        <VolumeX className="opacity-60" />
      )}
      {size !== 'icon' && <span>{label ?? 'Play'}</span>}
    </Button>
  )
}
