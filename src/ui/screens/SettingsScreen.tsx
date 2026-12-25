import { useEffect, useState } from 'react'
import type { ActionId, GraphicsQuality } from '../../core/types'
import { DEFAULT_SETTINGS } from '../../services/local/LocalSettingsService'
import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'
import { ScreenFrame } from '../common/ScreenFrame'

const ACTIONS: { id: ActionId; label: string }[] = [
  { id: 'forward', label: 'Move forward' },
  { id: 'backward', label: 'Move backward' },
  { id: 'left', label: 'Move left' },
  { id: 'right', label: 'Move right' },
  { id: 'jump', label: 'Jump' },
  { id: 'interact', label: 'Interact' },
]

const keyName = (code: string) => code.replace(/^Key/, '').replace(/^Digit/, '')

export function SettingsScreen() {
  const { settings, updateSettings, back, returnTo } = useGame()
  const [binding, setBinding] = useState<ActionId | null>(null)

  useEffect(() => {
    if (!binding) return
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault()
      if (e.code !== 'Escape') {
        const kb = { ...settings.keybindings }
        // Swap if the key is already used elsewhere, so no action is left unbound.
        const clash = (Object.keys(kb) as ActionId[]).find((a) => kb[a] === e.code)
        if (clash) kb[clash] = kb[binding]
        kb[binding] = e.code
        updateSettings({ keybindings: kb })
      }
      setBinding(null)
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [binding, settings.keybindings, updateSettings])

  return (
    <div className={`h-full w-full ${returnTo === 'playing' ? 'bg-void/90 backdrop-blur' : ''}`}>
      <ScreenFrame
        title="Settings"
        kicker="Saved on this device"
        onBack={back}
        actions={
          <Button variant="ghost" onClick={() => updateSettings({ ...DEFAULT_SETTINGS, keybindings: { ...DEFAULT_SETTINGS.keybindings } })}>
            Defaults
          </Button>
        }
      >
        <div className="grid max-w-5xl gap-4 lg:grid-cols-2">
          <section className="panel space-y-5 p-5">
            <h2 className="label">Audio</h2>
            <Slider label="Master volume" value={settings.masterVolume} onChange={(v) => updateSettings({ masterVolume: v })} />
            <Slider label="Music" value={settings.musicVolume} onChange={(v) => updateSettings({ musicVolume: v })} />
            <Slider label="Effects" value={settings.sfxVolume} onChange={(v) => updateSettings({ sfxVolume: v })} />
            <Toggle label="Dialogue subtitles" value={settings.subtitles} onChange={(v) => updateSettings({ subtitles: v })} />
          </section>

          <section className="panel space-y-5 p-5">
            <h2 className="label">Graphics</h2>
            <div>
              <div className="mb-2 text-sm text-white/80">Quality</div>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <Button key={q} variant={settings.graphics === q ? 'cyan' : 'ghost'} className="px-2 text-xs" onClick={() => updateSettings({ graphics: q })} aria-pressed={settings.graphics === q}>
                    {q}
                  </Button>
                ))}
              </div>
              <p className="mt-2 text-xs text-white/40">Low: no shadows, fewer particles, lower resolution. High: real-time shadows and full resolution.</p>
            </div>
            <Slider label="Field of view" value={settings.fov} min={60} max={100} step={1} format={(v) => `${v}°`} onChange={(v) => updateSettings({ fov: v })} />
          </section>

          <section className="panel space-y-5 p-5">
            <h2 className="label">Mouse</h2>
            <Slider label="Sensitivity" value={settings.mouseSensitivity} min={0.1} max={3} step={0.05} format={(v) => v.toFixed(2)} onChange={(v) => updateSettings({ mouseSensitivity: v })} />
            <Toggle label="Invert vertical look" value={settings.invertY} onChange={(v) => updateSettings({ invertY: v })} />
          </section>

          <section className="panel p-5">
            <h2 className="label mb-4">Controls</h2>
            <ul className="space-y-2">
              {ACTIONS.map((a) => (
                <li key={a.id} className="flex items-center justify-between text-sm">
                  <span className="text-white/80">{a.label}</span>
                  <button
                    className={`min-w-24 border px-3 py-1 font-mono text-xs ${binding === a.id ? 'animate-pulse border-neon-magenta text-neon-magenta' : 'border-neon-cyan/40 text-neon-cyan hover:border-neon-cyan'}`}
                    onClick={() => setBinding(a.id)}
                  >
                    {binding === a.id ? 'press a key…' : keyName(settings.keybindings[a.id])}
                  </button>
                </li>
              ))}
              <li className="flex justify-between text-sm text-white/50">
                <span>Pause</span>
                <span className="font-mono text-xs">Esc (fixed)</span>
              </li>
              <li className="flex justify-between text-sm text-white/50">
                <span>Look around</span>
                <span className="font-mono text-xs">Mouse</span>
              </li>
            </ul>
          </section>
        </div>
      </ScreenFrame>
    </div>
  )
}

function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  format = (v: number) => `${Math.round(v * 100)}%`,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  format?: (v: number) => string
}) {
  return (
    <label className="block">
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-white/80">{label}</span>
        <span className="font-mono text-xs text-neon-cyan">{format(value)}</span>
      </div>
      <input type="range" className="w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-sm">
      <span className="text-white/80">{label}</span>
      <input type="checkbox" className="h-4 w-4 accent-[#22e4ff]" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
