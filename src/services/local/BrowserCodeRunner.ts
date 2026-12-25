import { runChallenge } from '../../game/code/runners/browser'
import type { CodeRunnerService } from '../interfaces'

/** Phase 1: runs challenge code in browser sandboxes (Worker / sandboxed iframe / sql.js Worker). */
export class BrowserCodeRunner implements CodeRunnerService {
  run: CodeRunnerService['run'] = (challenge, files, mode, hooks, currentFile) => runChallenge(challenge, files, mode, hooks, currentFile)
}
