import { lazy, Suspense, useEffect } from 'react'
import { services } from './services'
import { useGame } from './state/gameStore'
import { Toasts } from './ui/common/Toasts'
import { Loading } from './ui/common/Loading'
import { AchievementsScreen } from './ui/screens/AchievementsScreen'
import { BootScreen } from './ui/screens/BootScreen'
import { CommandCentre } from './ui/screens/CommandCentre'
import { CreditsScreen } from './ui/screens/CreditsScreen'
import { MainMenu } from './ui/screens/MainMenu'
import { MissionSelect } from './ui/screens/MissionSelect'
import { NewProfile } from './ui/screens/NewProfile'
import { PortfolioScreen } from './ui/screens/PortfolioScreen'
import { UpgradesScreen } from './ui/screens/UpgradesScreen'
import { ProfilesScreen } from './ui/screens/ProfilesScreen'
import { ResultsScreen } from './ui/screens/ResultsScreen'
import { SettingsScreen } from './ui/screens/SettingsScreen'

// The 3D game and menu backdrop are code-split so the boot screen appears instantly.
const PlayScreen = lazy(() => import('./ui/screens/PlayScreen'))
const MenuBackdrop = lazy(() => import('./world/MenuBackdrop'))

export function App() {
  const screen = useGame((s) => s.screen)
  const returnTo = useGame((s) => s.returnTo)
  const init = useGame((s) => s.init)

  useEffect(() => {
    void init()
  }, [init])

  // Browsers only allow audio after a user gesture. Unlock on the first click/key anywhere,
  // not just on the boot screen, so music also starts after a reload or a mid-game resume.
  useEffect(() => {
    const unlock = () => services.audio.unlock()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  // Keep the 3D world mounted while Settings is open over a paused mission.
  const inGame = screen === 'playing' || (screen === 'settings' && returnTo === 'playing')
  const menuish = screen !== 'boot' && !inGame

  return (
    <div className="relative h-full w-full overflow-hidden bg-void">
      {menuish && (
        <Suspense fallback={null}>
          <MenuBackdrop />
        </Suspense>
      )}
      <div className="scanlines vignette pointer-events-none absolute inset-0 z-10" />
      <div className="relative z-20 h-full w-full">
        {screen === 'boot' && <BootScreen />}
        {screen === 'menu' && <MainMenu />}
        {screen === 'new-profile' && <NewProfile />}
        {screen === 'profiles' && <ProfilesScreen />}
        {screen === 'command' && <CommandCentre />}
        {screen === 'missions' && <MissionSelect />}
        {screen === 'achievements' && <AchievementsScreen />}
        {screen === 'portfolio' && <PortfolioScreen />}
        {screen === 'upgrades' && <UpgradesScreen />}
        {screen === 'credits' && <CreditsScreen />}
        {screen === 'results' && <ResultsScreen />}
        {inGame && (
          <Suspense fallback={<Loading label="Loading environment" />}>
            <PlayScreen />
          </Suspense>
        )}
      </div>
      {/* Settings can open over gameplay (from the pause menu), so it sits above the play layer. */}
      {screen === 'settings' && (
        <div className="absolute inset-0 z-40">
          <SettingsScreen />
        </div>
      )}
      <Toasts />
    </div>
  )
}
