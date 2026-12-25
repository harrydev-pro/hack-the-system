import { useEffect } from 'react'
import { useIsPortrait, useIsTouch } from '../../engine/device'
import { useGame } from '../../state/gameStore'
import { useMission } from '../../state/missionStore'
import { GameScene } from '../../world/GameScene'
import { ChoiceBox } from '../hud/ChoiceBox'
import { DialogueBox } from '../hud/DialogueBox'
import { DocumentViewer } from '../hud/DocumentViewer'
import { Hud } from '../hud/Hud'
import { PauseMenu } from '../hud/PauseMenu'
import { RotatePrompt } from '../hud/RotatePrompt'
import { TouchControls } from '../hud/TouchControls'
import { IdeOverlay } from '../ide/IdeOverlay'
import { PuzzleHost } from '../puzzles/PuzzleHost'
import { WorkstationOS } from '../workstation/WorkstationOS'

/** Gameplay: the 3D scene plus every in-mission overlay. */
export default function PlayScreen() {
  const missionId = useGame((s) => s.activeMissionId)
  const start = useMission((s) => s.start)
  const loaded = useMission((s) => s.mission?.id === missionId)
  const touch = useIsTouch()
  const portrait = useIsPortrait()

  useEffect(() => {
    if (missionId) start(missionId)
  }, [missionId, start])

  if (!loaded) return null

  return (
    <div className="absolute inset-0" style={touch ? { touchAction: 'none' } : undefined}>
      <GameScene />
      <div className="safe-area pointer-events-none">
        <Hud />
        {touch && (
          <div className="pointer-events-auto absolute inset-0">
            <TouchControls />
          </div>
        )}
      </div>
      <DocumentViewer />
      <WorkstationOS />
      <IdeOverlay />
      <PuzzleHost />
      <PauseMenu />
      <DialogueBox />
      <ChoiceBox />
      {touch && portrait && <RotatePrompt />}
    </div>
  )
}
