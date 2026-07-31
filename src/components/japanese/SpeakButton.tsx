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
 * Pronounces Japanese text via the TTS provider. Gracefully disables itself with
 * an explanatory tooltip when no Japanese voice is available (Web Speech voice
 * availability varies by OS/browser).
 */
export function SpeakButton({ text, label, className, size = 'icon', variant = 'ghost', ...rest }: SpeakButtonProps) {
  const { canSpeak, speaking, speak } = useTts()

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={cn(className)}
      disabled={!canSpeak}
      aria-label={label ?? `Play pronunciation of ${text}`}
      title={canSpeak ? (label ?? 'Play pronunciation') : 'No Japanese voice available on this device'}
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
