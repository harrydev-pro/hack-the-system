import type { ProjectFiles } from '../types'
import { ch1Solutions } from './chapter1.solutions'
import { ch2Solutions } from './chapter2.solutions'
import { ch3Solutions } from './chapter3.solutions'
import { m01Solutions } from './m01.solutions'

/** TEST-ONLY: every reference solution, keyed by challenge id. Never import from game code. */
export const SOLUTIONS: Record<string, ProjectFiles> = { ...m01Solutions, ...ch1Solutions, ...ch2Solutions, ...ch3Solutions }
