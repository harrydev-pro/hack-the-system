import type { ButtonHTMLAttributes } from 'react'
import { services } from '../../services'

type Variant = 'cyan' | 'magenta' | 'ghost'

/** Game button with hover/click sound. */
export function Button({ variant = 'cyan', className = '', onClick, onMouseEnter, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const v = variant === 'magenta' ? 'btn-magenta' : variant === 'ghost' ? 'btn-ghost' : ''
  return (
    <button
      type="button"
      className={`btn ${v} ${className}`}
      onMouseEnter={(e) => {
        if (!e.currentTarget.disabled) services.audio.playSfx('hover')
        onMouseEnter?.(e)
      }}
      onClick={(e) => {
        services.audio.playSfx('click')
        onClick?.(e)
      }}
      {...rest}
    />
  )
}
