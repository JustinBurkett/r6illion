import { puzzles, type PuzzleAnswer, type RankTier } from '../data/puzzles'

export const START_DATE = '2026-12-04'
export const ROUND_SECONDS = 25
export const STORAGE_KEY = 'r6-krillion:v1'

export const RANK_POINTS: Record<RankTier, number> = {
  Bronze: 100,
  Silver: 200,
  Gold: 350,
  Platinum: 500,
  Diamond: 750,
  Champion: 1000,
}

export const RANK_COLORS: Record<RankTier, string> = {
  Bronze: 'bronze',
  Silver: 'silver',
  Gold: 'gold',
  Platinum: 'platinum',
  Diamond: 'diamond',
  Champion: 'champion',
}

export interface RoundResult {
  answer: PuzzleAnswer | null
  timedOut: boolean
}

export interface GameRun {
  dayIndex: number
  puzzleId: string
  rounds: Array<RoundResult | null>
  currentRoundIndex: number
  expiresAt: number | null
  started?: boolean
  pausedSeconds?: number | null
  completed: boolean
  hasCompleted?: boolean
  bestScore?: number
  bestTimedOut?: boolean
  timedOut: boolean
  score: number
  streak: number
}

export interface GameStore {
  runs: Record<string, GameRun>
  currentStreak: number
  lastRankedDayIndex: number | null
}

export const emptyStore = (): GameStore => ({
  runs: {},
  currentStreak: 0,
  lastRankedDayIndex: null,
})

function isLegacyEmeraldTier(tier: unknown): boolean {
  return tier === 'Emerald'
}

export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[ø]/g, 'o')
    .replace(/[ł]/g, 'l')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]/g, '')
}

export function getDevDateOverride(): string | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null

  const dateValue = new URLSearchParams(window.location.search).get('date')
  if (!dateValue || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return null

  const parsedDate = new Date(`${dateValue}T00:00:00.000Z`)
  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== dateValue
  ) {
    return null
  }

  return dateValue
}

export function getTodayIndex(now = new Date()): number {
  const [year, month, day] = START_DATE.split('-').map(Number)
  const dateOverride = getDevDateOverride()
  const localToday = dateOverride
    ? new Date(`${dateOverride}T00:00:00.000Z`).getTime()
    : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const launch = Date.UTC(year, month - 1, day)
  return Math.max(0, Math.floor((localToday - launch) / 86_400_000))
}

export function getPuzzleForDay(dayIndex: number) {
  const date = getDateForDay(dayIndex)
  const dateKey = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

  return (
    puzzles.find((puzzle) => puzzle.date === dateKey) ??
    puzzles[dayIndex % puzzles.length]
  )
}

export function getDateForDay(dayIndex: number): Date {
  const [year, month, day] = START_DATE.split('-').map(Number)
  return new Date(year, month - 1, day + dayIndex)
}

export function getDayLabel(dayIndex: number): string {
  return getDateForDay(dayIndex).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function createRun(dayIndex: number): GameRun {
  return {
    dayIndex,
    puzzleId: getPuzzleForDay(dayIndex).id,
    rounds: Array.from({ length: 5 }, () => null),
    currentRoundIndex: 0,
    expiresAt: null,
    started: false,
    pausedSeconds: null,
    completed: false,
    timedOut: false,
    score: 0,
    streak: 0,
  }
}

export function findAnswer(
  roundAnswers: PuzzleAnswer[],
  guess: string,
): PuzzleAnswer | undefined {
  const normalizedGuess = normalizeAnswer(guess)
  if (!normalizedGuess) return undefined

  return roundAnswers.find((answer) =>
    [answer.name, ...(answer.aliases ?? [])].some(
      (candidate) => normalizeAnswer(candidate) === normalizedGuess,
    ),
  )
}

export function getOverallRank(score: number, timedOut: boolean): string {
  let rank = 'Copper'
  if (score >= 4250) rank = 'Champion'
  else if (score >= 3250) rank = 'Diamond I'
  else if (score >= 2500) rank = 'Platinum'
  else if (score >= 1750) rank = 'Gold'
  else if (score >= 1000) rank = 'Silver'
  else if (score >= 500) rank = 'Bronze'

  if (timedOut && rank === 'Champion') return 'Diamond I'
  return rank
}

export function loadStore(): GameStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyStore()

    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'runs' in parsed &&
      typeof parsed.runs === 'object' &&
      parsed.runs !== null &&
      'currentStreak' in parsed &&
      typeof parsed.currentStreak === 'number' &&
      'lastRankedDayIndex' in parsed
    ) {
      const store = parsed as GameStore
      for (const savedRun of Object.values(store.runs)) {
        for (const result of savedRun.rounds) {
          if (result?.answer && isLegacyEmeraldTier(result.answer.tier)) {
            result.answer.tier = 'Platinum'
          }
        }
      }
      return store
    }

    throw new Error('Saved game data has an unexpected format.')
  } catch (error) {
    if (error instanceof SyntaxError) {
      console.error('Could not parse saved R6 Krillion data.', error)
    } else if (error instanceof Error && error.message !== 'Saved game data has an unexpected format.') {
      console.error('Could not load saved R6 Krillion data.', error)
    }
    return emptyStore()
  }
}

export function saveStore(store: GameStore): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

export function getFinalStreak(
  store: GameStore,
  dayIndex: number,
): number {
  if (store.lastRankedDayIndex === dayIndex) {
    return store.currentStreak
  }

  return store.lastRankedDayIndex === dayIndex - 1
    ? store.currentStreak + 1
    : 1
}

export function getFinalRank(points: number): RankTier | 'Copper' {
  if (points >= 1000) return 'Champion'
  if (points >= 750) return 'Diamond'
  if (points >= 500) return 'Platinum'
  if (points >= 350) return 'Gold'
  if (points >= 200) return 'Silver'
  if (points >= 100) return 'Bronze'
  return 'Copper'
}

export function getShareSquare(result: RoundResult | null): string {
  if (!result || result.timedOut || !result.answer) return '⬛'
  const squares: Record<RankTier, string> = {
    Champion: '🟥',
    Diamond: '🟪',
    Platinum: '🟦',
    Gold: '🟨',
    Silver: '⬜',
    Bronze: '🟫',
  }
  return squares[result.answer.tier]
}
