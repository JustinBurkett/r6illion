import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import {
  getDateForDay,
  getDayLabel,
  getFinalStreak,
  getOverallRank,
  getPuzzleForDay,
  getShareSquare,
  getTodayIndex,
  findAnswer,
  createRun,
  loadStore,
  RANK_POINTS,
  ROUND_SECONDS,
  saveStore,
  type GameRun,
  type GameStore,
  type RoundResult,
} from './lib/game'
import type { PuzzleAnswer, RankTier } from './data/puzzles'

const rankBadgeClasses: Record<RankTier, string> = {
  Bronze: 'border-rank-bronze/40 bg-rank-bronze/10 text-rank-bronze',
  Silver: 'border-rank-silver/40 bg-rank-silver/10 text-rank-silver',
  Gold: 'border-rank-gold/40 bg-rank-gold/10 text-rank-gold',
  Platinum: 'border-rank-platinum/40 bg-rank-platinum/10 text-rank-platinum',
  Diamond: 'border-rank-diamond/40 bg-rank-diamond/10 text-rank-diamond',
  Champion: 'border-rank-champion/40 bg-rank-champion/10 text-rank-champion',
}

const rankColorClasses: Record<RankTier, string> = {
  Bronze: 'text-rank-bronze',
  Silver: 'text-rank-silver',
  Gold: 'text-rank-gold',
  Platinum: 'text-rank-platinum',
  Diamond: 'text-rank-diamond',
  Champion: 'text-rank-champion',
}

const rankTiers: RankTier[] = [
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Champion',
]

const RANK_IMAGES: Record<RankTier, string> = {
  Bronze: '/ranks/bronze.svg',
  Silver: '/ranks/silver.svg',
  Gold: '/ranks/gold.png',
  Platinum: '/ranks/platinum.png',
  Diamond: '/ranks/diamond.png',
  Champion: '/ranks/champion.png',
}

interface RevealState {
  dayIndex: number
  roundIndex: number
  phase: 'diving' | 'landed'
  sweepStarted: boolean
  activeTierIndex: number
}

const overallRankOrder = [
  'Copper',
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond I',
  'Champion',
]

function RankLogo({ tier }: { tier: RankTier }) {
  const [imageFailed, setImageFailed] = useState(false)

  return imageFailed ? (
    <span
      aria-hidden="true"
      className={`rank-logo-fallback ${rankColorClasses[tier]}`}
    >
      {tier[0]}
    </span>
  ) : (
    <img
      alt=""
      className="h-full w-full object-contain"
      onError={() => setImageFailed(true)}
      src={RANK_IMAGES[tier]}
    />
  )
}

function App() {
  const [todayIndex, setTodayIndex] = useState(() => getTodayIndex())
  const [screen, setScreen] = useState<'home' | 'game'>('home')
  const [store, setStore] = useState<GameStore>(() => loadStore())
  const [now, setNow] = useState(Date.now())
  const [guess, setGuess] = useState('')
  const [invalidGuess, setInvalidGuess] = useState(false)
  const [storageWarning, setStorageWarning] = useState('')
  const [shareFeedback, setShareFeedback] = useState('')
  const [revealState, setRevealState] = useState<RevealState | null>(null)
  const [animatedScore, setAnimatedScore] = useState<{
    dayIndex: number
    roundIndex: number
    value: number
  } | null>(null)

  const puzzle = getPuzzleForDay(todayIndex)
  const run = store.runs[String(todayIndex)]
  const currentRound = run?.completed
    ? undefined
    : puzzle.rounds[run?.currentRoundIndex ?? 0]
  const currentRoundIndex = run?.currentRoundIndex ?? 0
  const roundResult = run?.rounds[currentRoundIndex] ?? null
  const roundComplete = Boolean(run && !run.completed && roundResult)
  const matchingReveal =
    revealState?.dayIndex === todayIndex &&
    revealState.roundIndex === currentRoundIndex
  const isRevealing =
    Boolean(roundComplete && roundResult?.answer && matchingReveal) &&
    revealState?.phase === 'diving'
  const targetTierIndex = roundResult?.answer
    ? rankTiers.indexOf(roundResult.answer.tier)
    : 0
  const sweepDuration = 500 + (1700 * targetTierIndex) / (rankTiers.length - 1)
  const isScoreAnimating =
    Boolean(matchingReveal && revealState?.phase === 'landed') &&
    Boolean(roundResult?.answer && run)
  const isScoreCountUpActive = isRevealing || isScoreAnimating
  const animatedScoreMatches =
    animatedScore?.dayIndex === todayIndex &&
    animatedScore.roundIndex === currentRoundIndex
  const scoreToDisplay =
    isScoreCountUpActive && roundResult?.answer && run
      ? animatedScoreMatches
        ? animatedScore.value
        : run.score - RANK_POINTS[roundResult.answer.tier]
      : run?.score ?? 0
  const todayRun = store.runs[String(todayIndex)]
  const deadline = run?.expiresAt
  const secondsLeft =
    deadline === null || deadline === undefined || run?.completed
      ? 0
      : Math.max(0, Math.ceil((deadline - now) / 1000))
  const nextReset = new Date(now)
  nextReset.setHours(24, 0, 0, 0)
  const resetSeconds = Math.max(0, Math.floor((nextReset.getTime() - now) / 1000))
  const resetCountdown = [
    Math.floor(resetSeconds / 3600),
    Math.floor((resetSeconds % 3600) / 60),
    resetSeconds % 60,
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
  const completedRuns = Object.values(store.runs).filter(
    (savedRun) => savedRun.completed || savedRun.hasCompleted,
  )
  const highestRank =
    completedRuns.length > 0
      ? completedRuns
          .map((savedRun) =>
            getOverallRank(
              savedRun.bestScore ?? savedRun.score,
              savedRun.bestTimedOut ?? savedRun.timedOut,
            ),
          )
          .sort(
            (left, right) =>
              overallRankOrder.indexOf(right) - overallRankOrder.indexOf(left),
          )[0]
      : null

  useEffect(() => {
    const activeGameTimer = Boolean(
      screen === 'game' &&
        run &&
        !run.completed &&
        run.expiresAt !== null &&
        !roundComplete,
    )
    const showResetCountdown = screen === 'home' && todayRun?.completed
    if (!activeGameTimer && !showResetCountdown) {
      return
    }

    const timer = window.setInterval(
      () => setNow(Date.now()),
      showResetCountdown ? 1000 : 200,
    )
    return () => window.clearInterval(timer)
  }, [screen, run, roundComplete, todayRun?.completed])

  useEffect(() => {
    const nextMidnight = new Date()
    nextMidnight.setHours(24, 0, 0, 25)
    const timeout = window.setTimeout(() => {
      const newIndex = getTodayIndex()
      setTodayIndex(newIndex)
      setScreen('home')
    }, Math.max(1000, nextMidnight.getTime() - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [todayIndex])

  useEffect(() => {
    const key = String(todayIndex)
    setStore((current) => {
      if (current.runs[key]) return current
      return {
        ...current,
        runs: { ...current.runs, [key]: createRun(todayIndex) },
      }
    })
  }, [todayIndex])

  useEffect(() => {
    if (screen !== 'home' || !run || run.completed || run.expiresAt === null) {
      return
    }

    const remainingSeconds = Math.max(
      0,
      Math.ceil((run.expiresAt - Date.now()) / 1000),
    )
    setStore((current) => ({
      ...current,
      runs: {
        ...current.runs,
        [String(todayIndex)]: {
          ...run,
          expiresAt: null,
          started: true,
          pausedSeconds: remainingSeconds,
        },
      },
    }))
  }, [screen, run, todayIndex])

  useEffect(() => {
    try {
      saveStore(store)
    } catch (error) {
      console.error('Could not save R6 Krillion progress.', error)
      setStorageWarning('Progress could not be saved in this browser.')
    }
  }, [store])

  useEffect(() => {
    setGuess('')
    setInvalidGuess(false)
    setShareFeedback('')
  }, [todayIndex, currentRoundIndex, run?.completed])

  const lockRound = useCallback(
    (result: RoundResult, expectedRoundIndex = currentRoundIndex) => {
      const dayIndex = todayIndex
      setStore((previous) => {
        const key = String(dayIndex)
        const current = previous.runs[key]
        if (
          !current ||
          current.completed ||
          current.currentRoundIndex !== expectedRoundIndex ||
          current.rounds[current.currentRoundIndex] !== null
        ) {
          return previous
        }

        const rounds = [...current.rounds]
        rounds[current.currentRoundIndex] = result
        const score = rounds.reduce(
          (total, roundResult) =>
            total +
            (roundResult?.answer ? RANK_POINTS[roundResult.answer.tier] : 0),
          0,
        )
        const timedOut = rounds.some((roundResult) => roundResult?.timedOut)
        const nextRun: GameRun = {
          ...current,
          rounds,
          expiresAt: null,
          timedOut,
          score,
        }

        return {
          ...previous,
          runs: { ...previous.runs, [key]: nextRun },
        }
      })
      window.scrollTo(0, 0)
    },
    [currentRoundIndex, todayIndex],
  )

  const continueRound = useCallback(
    (expectedRoundIndex = currentRoundIndex) => {
      const dayIndex = todayIndex
      setStore((previous) => {
        const key = String(dayIndex)
        const current = previous.runs[key]
        if (
          !current ||
          current.completed ||
          current.currentRoundIndex !== expectedRoundIndex ||
          current.rounds[current.currentRoundIndex] === null
        ) {
          return previous
        }

        const nextRoundIndex = current.currentRoundIndex + 1
        const completed = nextRoundIndex >= 5
        const streak =
          completed
            ? getFinalStreak(previous, dayIndex)
            : current.streak
        const previousBest = current.hasCompleted
          ? {
              score: current.bestScore ?? current.score,
              timedOut: current.bestTimedOut ?? current.timedOut,
            }
          : null
        const isNewBest =
          !previousBest ||
          overallRankOrder.indexOf(getOverallRank(current.score, current.timedOut)) >
            overallRankOrder.indexOf(
              getOverallRank(previousBest.score, previousBest.timedOut),
            )
        const nextRun: GameRun = {
          ...current,
          currentRoundIndex: nextRoundIndex,
          expiresAt: completed ? null : Date.now() + ROUND_SECONDS * 1000,
          started: true,
          pausedSeconds: null,
          completed,
          streak,
          hasCompleted: completed || current.hasCompleted,
          bestScore: completed && isNewBest
            ? current.score
            : current.bestScore ?? previousBest?.score,
          bestTimedOut: completed && isNewBest
            ? current.timedOut
            : current.bestTimedOut ?? previousBest?.timedOut,
        }

        return {
          ...previous,
          runs: { ...previous.runs, [key]: nextRun },
            currentStreak: completed ? streak : previous.currentStreak,
          lastRankedDayIndex:
              completed ? dayIndex : previous.lastRankedDayIndex,
        }
      })
      window.scrollTo(0, 0)
    },
    [currentRoundIndex, todayIndex],
  )

  const deployDay = useCallback(
    () => {
      const dayIndex = todayIndex
      setStore((previous) => {
        const key = String(dayIndex)
        const current = previous.runs[key] ?? createRun(dayIndex)
        if (current.completed || current.rounds[current.currentRoundIndex]) {
          return {
            ...previous,
            runs: { ...previous.runs, [key]: current },
          }
        }

        const remainingSeconds =
          current.started &&
          current.pausedSeconds !== null &&
          current.pausedSeconds !== undefined
            ? current.pausedSeconds ?? ROUND_SECONDS
            : current.started && current.expiresAt !== null
              ? Math.max(
                  0,
                  Math.ceil((current.expiresAt - Date.now()) / 1000),
                )
              : ROUND_SECONDS
        const nextRun: GameRun = {
          ...current,
          expiresAt: Date.now() + remainingSeconds * 1000,
          started: true,
          pausedSeconds: null,
        }
        return {
          ...previous,
          runs: { ...previous.runs, [key]: nextRun },
        }
      })
      setScreen('game')
      window.scrollTo(0, 0)
    },
    [todayIndex],
  )

  const playAgain = useCallback(() => {
    const dayIndex = todayIndex
    setStore((previous) => {
      const key = String(dayIndex)
      const completedRun = previous.runs[key]
      if (!completedRun?.completed && !completedRun?.hasCompleted) {
        return previous
      }

      const nextRun: GameRun = {
        ...createRun(dayIndex),
        expiresAt: Date.now() + ROUND_SECONDS * 1000,
        started: true,
        hasCompleted: true,
        bestScore: completedRun.bestScore ?? completedRun.score,
        bestTimedOut: completedRun.bestTimedOut ?? completedRun.timedOut,
        streak: completedRun.streak,
      }

      return {
        ...previous,
        runs: { ...previous.runs, [key]: nextRun },
      }
    })
    setRevealState(null)
    setAnimatedScore(null)
    setGuess('')
    setInvalidGuess(false)
    setNow(Date.now())
    setScreen('game')
    window.scrollTo(0, 0)
  }, [todayIndex])

  useEffect(() => {
    if (!roundComplete) return

    function handleResultEnter(event: KeyboardEvent) {
      if (event.key !== 'Enter' || isRevealing) return
      event.preventDefault()
      continueRound(currentRoundIndex)
    }

    window.addEventListener('keydown', handleResultEnter)
    return () => window.removeEventListener('keydown', handleResultEnter)
  }, [roundComplete, isRevealing, currentRoundIndex, continueRound])

  useEffect(() => {
    if (
      !roundComplete ||
      !roundResult?.answer ||
      !matchingReveal ||
      revealState?.phase !== 'diving'
    ) {
      return
    }

    const duration = sweepDuration
    const matchesCurrentRound = (state: RevealState | null) =>
      state !== null &&
      state.dayIndex === todayIndex &&
      state.roundIndex === currentRoundIndex &&
      state.phase === 'diving'
    const animationFrame = window.requestAnimationFrame(() => {
      setRevealState((state) =>
        state && matchesCurrentRound(state)
          ? { ...state, sweepStarted: true }
          : state,
      )
    })
    const stageTimers = rankTiers
      .slice(1, targetTierIndex + 1)
      .map((_, index) =>
        window.setTimeout(
          () => {
            setRevealState((state) =>
              state && matchesCurrentRound(state)
                ? { ...state, activeTierIndex: index + 1 }
                : state,
            )
          },
          duration *
            (1 - Math.sqrt(1 - (index + 1) / targetTierIndex)),
        ),
      )
    const finishTimer = window.setTimeout(() => {
      setRevealState((state) =>
        state && matchesCurrentRound(state)
          ? {
              ...state,
              phase: 'landed',
              sweepStarted: true,
              activeTierIndex: targetTierIndex,
            }
          : state,
      )
    }, duration)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      stageTimers.forEach(window.clearTimeout)
      window.clearTimeout(finishTimer)
    }
  }, [
    roundComplete,
    roundResult?.answer,
    matchingReveal,
    revealState?.phase,
    targetTierIndex,
    sweepDuration,
    todayIndex,
    currentRoundIndex,
  ])

  useEffect(() => {
    if (
      !roundComplete ||
      !roundResult?.answer ||
      !matchingReveal ||
      revealState?.phase !== 'landed' ||
      !run
    ) {
      return
    }

    const startScore = run.score - RANK_POINTS[roundResult.answer.tier]
    const endScore = run.score
    const duration = 850
    let frame = 0
    let startTime: number | null = null

    function tick(timestamp: number) {
      if (startTime === null) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      const easedProgress = 1 - (1 - progress) ** 3
      setAnimatedScore({
        dayIndex: todayIndex,
        roundIndex: currentRoundIndex,
        value: Math.round(startScore + (endScore - startScore) * easedProgress),
      })
      if (progress < 1) frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [
    roundComplete,
    roundResult?.answer,
    matchingReveal,
    revealState?.phase,
    run,
    todayIndex,
    currentRoundIndex,
  ])

  useEffect(() => {
    if (
      !run ||
      run.completed ||
      run.started === false ||
      run.expiresAt === null ||
      roundComplete ||
      secondsLeft > 0
    ) {
      return
    }
    if (run.rounds[run.currentRoundIndex] !== null) return
    lockRound({ answer: null, timedOut: true }, run.currentRoundIndex)
  }, [run, roundComplete, secondsLeft, lockRound])

  function handleGuessSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!run || !currentRound || run.completed || roundComplete || secondsLeft <= 0) return

    const answer = findAnswer(currentRound.answers, guess)
    if (!answer) {
      setInvalidGuess(true)
      setGuess('')
      window.setTimeout(() => setInvalidGuess(false), 650)
      return
    }

    lockRound({ answer, timedOut: false }, currentRoundIndex)
    setRevealState({
      dayIndex: todayIndex,
      roundIndex: currentRoundIndex,
      phase: 'diving',
      sweepStarted: false,
      activeTierIndex: 0,
    })
  }

  function returnHome() {
    if (run && !run.completed) {
      const confirmed = window.confirm(
        'Return to the tactical lobby? Your progress will be saved and the active round timer will pause.',
      )
      if (!confirmed) return
    }
    setStore((previous) => {
      const key = String(todayIndex)
      const current = previous.runs[key]
      if (!current || current.completed || current.expiresAt === null) {
        return previous
      }

      const pausedSeconds = Math.max(
        0,
        Math.ceil((current.expiresAt - Date.now()) / 1000),
      )
      return {
        ...previous,
        runs: {
          ...previous.runs,
          [key]: {
            ...current,
            expiresAt: null,
            started: true,
            pausedSeconds,
          },
        },
      }
    })
    setScreen('home')
  }

  function viewTodaySummary() {
    setScreen('game')
  }

  async function copyResults() {
    if (!run?.completed) return
    const rank = getOverallRank(run.score, run.timedOut)
    const squares = run.rounds.map(getShareSquare).join('')
    const resultText = [
      `R6 KRILLION #${todayIndex + 1}`,
      squares,
      `${rank} · ${run.score.toLocaleString()} MMR`,
      `🔥 ${run.streak} day streak`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(resultText)
      setShareFeedback('Results copied to clipboard.')
    } catch (error) {
      console.error('Could not copy R6 Krillion results.', error)
      setShareFeedback('Clipboard access failed. Please copy the results manually.')
    }
  }

  const championsForRound = (roundIndex: number): PuzzleAnswer[] => {
    const answers = puzzle.rounds[roundIndex].answers
    const championAnswers = answers.filter((answer) => answer.tier === 'Champion')
    if (championAnswers.length > 0) return championAnswers

    const highestTier = answers.reduce<RankTier | null>(
      (highest, answer) =>
        !highest || RANK_POINTS[answer.tier] > RANK_POINTS[highest]
          ? answer.tier
          : highest,
      null,
    )
    return highestTier
      ? answers.filter((answer) => answer.tier === highestTier)
      : []
  }

  return (
    <div className="min-h-[100dvh] bg-tactical-950 bg-cross-grid text-tactical-300">
      <header
        className={`border-b border-white/10 bg-tactical-900/90 ${
          screen === 'game' && run && !run.completed ? 'hidden sm:block' : ''
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-2.5 sm:px-8 sm:py-4">
          <a className="flex items-center gap-3" href="#" aria-label="R6 Krillion home">
            <span className="flex h-8 w-8 items-center justify-center border border-tactical-accent/70 bg-tactical-accent/10 font-display text-lg font-bold text-tactical-accent sm:h-10 sm:w-10 sm:text-xl">
              R6
            </span>
            <span>
              <span className="block font-display text-xl font-bold uppercase leading-none tracking-[0.16em] text-white">
                Krillion
              </span>
              <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.25em] text-tactical-400">
                Daily knowledge op
              </span>
            </span>
          </a>
          <div className="flex items-center gap-3">
            {storageWarning && (
              <span className="hidden text-xs text-rank-gold sm:inline">{storageWarning}</span>
            )}
            {screen === 'game' && (
              <button
                className={`font-display text-sm font-bold uppercase tracking-[0.13em] text-tactical-300 transition hover:text-tactical-accent ${
                  run && !run.completed ? 'hidden sm:inline-flex' : ''
                }`}
                onClick={returnHome}
                type="button"
              >
                ← Home
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        className={`mx-auto max-w-6xl px-5 sm:px-8 ${
          screen === 'game'
            ? 'pb-6 pt-3 sm:pb-12 sm:pt-10'
            : 'pb-12 pt-7 sm:pt-10'
        }`}
      >
        {screen === 'home' ? (
          <div className="space-y-6">
            <section className="panel-surface bg-tactical-scanlines relative overflow-hidden px-6 py-10 sm:px-10 sm:py-14">
              <div className="absolute -right-12 -top-8 h-40 w-40 rotate-45 border-[18px] border-tactical-accent/10" />
              <div className="relative max-w-3xl">
                <p className="mb-4 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.28em] text-tactical-accent">
                  <span className="h-px w-10 bg-tactical-accent" />
                  Tactical lobby // Daily operation
                </p>
                <h1 className="font-display text-5xl font-bold uppercase leading-[0.9] tracking-[0.04em] text-white sm:text-7xl">
                  R6 <span className="text-tactical-accent">Krillion</span>
                </h1>
                <p className="mt-6 max-w-2xl text-sm leading-6 text-tactical-300 sm:text-base">
                  5 rounds. 25 seconds per round. Guess the rarest valid Siege
                  answer to hit Champion.
                </p>
              </div>
            </section>

            <section className="panel-surface grid gap-0 overflow-hidden lg:grid-cols-[1fr_auto]">
              <div className="p-6 sm:p-9">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="border border-tactical-accent/40 bg-tactical-accent/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-tactical-accent">
                    Daily #{todayIndex + 1}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-wider text-tactical-400">
                    {getDayLabel(todayIndex)}
                  </span>
                  <span className="border border-tactical-accent/40 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-tactical-accent">
                    Ranked
                  </span>
                </div>

                {todayRun?.completed ? (
                  <div className="mt-8">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-tactical-400">
                      Today's operation complete
                    </p>
                    <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-3">
                      <div>
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-tactical-500">
                          Final rank
                        </span>
                        <span className="mt-1 inline-flex border border-tactical-accent/40 bg-tactical-accent/10 px-3 py-1 font-display text-xl font-bold uppercase tracking-wider text-tactical-accent">
                          {getOverallRank(todayRun.score, todayRun.timedOut)}
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-tactical-500">
                          Total MMR
                        </span>
                        <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-white">
                          {todayRun.score.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-tactical-500">
                          Streak
                        </span>
                        <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-white">
                          {store.currentStreak} days
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-tactical-500">
                          Next daily reset
                        </span>
                        <span className="mt-1 block font-mono text-2xl font-semibold tabular-nums text-tactical-accent">
                          {resetCountdown}
                        </span>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3 sm:mt-7">
                      <button
                        className="angled-button bg-tactical-accent px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.13em] text-tactical-950 transition hover:bg-white"
                        onClick={playAgain}
                        type="button"
                      >
                        Play Again
                      </button>
                      <button
                        className="angled-button border border-white/15 bg-white/[0.04] px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.13em] text-white transition hover:bg-white/10"
                        onClick={viewTodaySummary}
                        type="button"
                      >
                        View Today&apos;s Results
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-5">
                    <div>
                      <h2 className="font-display text-2xl font-bold uppercase tracking-wider text-white sm:text-3xl">
                        Your daily op is ready
                      </h2>
                      <p className="mt-2 text-sm text-tactical-400">
                        {todayRun?.started
                          ? 'Your saved progress is ready when you are.'
                          : 'Deploy when ready. Your first timer starts on entry.'}
                      </p>
                    </div>
                    <button
                      className="angled-button bg-tactical-accent px-8 py-4 font-display text-base font-bold uppercase tracking-[0.15em] text-tactical-950 shadow-[0_0_30px_rgba(217,255,67,0.12)] transition hover:bg-white"
                      onClick={deployDay}
                      type="button"
                    >
                      Play Daily
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center border-t border-white/10 bg-black/15 px-6 py-5 lg:border-l lg:border-t-0 lg:px-8">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-tactical-400">
                    Board status
                  </p>
                  <p className="mt-2 font-display text-lg font-bold uppercase tracking-wider text-white">
                    {todayRun?.completed
                      ? 'Complete'
                      : todayRun?.started
                        ? 'In progress'
                        : 'Awaiting deployment'}
                  </p>
                </div>
              </div>
            </section>

            <section aria-label="Player career statistics" className="grid gap-3 sm:grid-cols-3">
              {[
                ['Current streak', `${store.currentStreak} days`],
                ['Boards played', completedRuns.length.toLocaleString()],
                ['Highest rank', highestRank ?? '—'],
              ].map(([label, value]) => (
                <div className="panel-surface px-5 py-4" key={label}>
                  <p className="font-mono text-[9px] uppercase tracking-[0.19em] text-tactical-500">
                    {label}
                  </p>
                  <p className="mt-2 font-display text-xl font-bold uppercase tracking-wider text-white">
                    {value}
                  </p>
                </div>
              ))}
            </section>

            <details className="panel-surface group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-7">
                <span>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.2em] text-tactical-accent">
                    Field manual
                  </span>
                  <span className="mt-1 block font-display text-lg font-bold uppercase tracking-wider text-white">
                    How to play // Rank tiers
                  </span>
                </span>
                <span className="font-mono text-lg text-tactical-accent transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="border-t border-white/[0.08] px-5 py-5 sm:px-7">
                <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
                  <div className="space-y-3 text-sm leading-6 text-tactical-300">
                    <p><span className="text-tactical-accent">01 //</span> Five free-text rounds, each with a 25-second timer.</p>
                    <p><span className="text-tactical-accent">02 //</span> Enter any valid answer and lock in its rank-based MMR.</p>
                    <p><span className="text-tactical-accent">03 //</span> Timeout earns 0 MMR; a timeout cannot earn Champion.</p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(
                      [
                        ['Bronze', '+100 MMR'],
                        ['Silver', '+200 MMR'],
                        ['Gold', '+350 MMR'],
                        ['Platinum', '+500 MMR'],
                        ['Diamond', '+750 MMR'],
                        ['Champion', '+1,000 MMR'],
                      ] as const
                    ).map(([tier, points]) => (
                      <div
                        className="flex items-center justify-between border border-white/[0.07] bg-black/15 px-3 py-2"
                        key={tier}
                      >
                        <span className={`font-display text-sm font-bold uppercase tracking-wider ${rankBadgeClasses[tier].split(' ').at(-1)}`}>
                          {tier}
                        </span>
                        <span className="font-mono text-[11px] text-tactical-300">
                          {points}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </details>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-tactical-600">
              <span>Unofficial fan-made trivia · Not affiliated with Ubisoft</span>
              <span>Daily reset · {getDateForDay(todayIndex).toLocaleDateString()}</span>
            </footer>
          </div>
        ) : (
          <>
          {run && !run.completed && (
            <div className="sticky top-0 z-30 -mx-5 -mt-3 mb-3 flex items-center justify-between gap-2 border-y border-white/10 bg-tactical-900/95 px-3 py-2 backdrop-blur sm:hidden">
              <button
                className="shrink-0 font-display text-xs font-bold uppercase tracking-wide text-tactical-300"
                onClick={returnHome}
                type="button"
              >
                ← Home
              </button>
              <span className="shrink-0 font-mono text-[10px] uppercase text-tactical-300">
                {currentRoundIndex + 1}/5
              </span>
              <span className="min-w-0 truncate font-mono text-[10px] tabular-nums text-tactical-accent">
                {scoreToDisplay.toLocaleString()} MMR
              </span>
              <span
                aria-label={
                  roundComplete ? 'Round complete' : `${secondsLeft} seconds remaining`
                }
                className={`timer-display shrink-0 border px-2 py-1 font-mono text-xs font-bold tabular-nums ${
                  roundComplete
                    ? 'border-tactical-accent/40 bg-tactical-accent/10 text-tactical-accent'
                    : secondsLeft <= 8
                      ? 'border-rank-champion/50 bg-rank-champion/10 text-rank-champion'
                      : 'border-white/10 bg-black/20 text-white'
                }`}
                role={roundComplete ? 'status' : 'timer'}
              >
                {roundComplete
                  ? 'LOCKED'
                  : `00:${String(secondsLeft).padStart(2, '0')}`}
              </span>
            </div>
          )}

          <div className="mb-3 hidden flex-wrap items-end justify-between gap-4 sm:mb-8 sm:flex">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-tactical-400">
              <span className="h-px w-8 bg-tactical-accent" />
              Tactical trivia // Daily challenge
            </div>
            <h1 className="font-display text-4xl font-bold uppercase leading-none tracking-[0.04em] text-white sm:text-5xl">
              R6 <span className="text-tactical-accent">Krillion</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-tactical-400">
              Five rounds. Twenty-five seconds each. Recall the answer, lock your
              rank, and climb the ladder.
            </p>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <div className="border-l border-tactical-accent/60 pl-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-tactical-400">
                Challenge
              </p>
              <p className="mt-1 font-display text-lg font-bold uppercase text-white">
                #{todayIndex + 1}
              </p>
            </div>
            <div className="border-l border-white/15 pl-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-tactical-400">
                Date
              </p>
              <p className="mt-1 font-display text-lg font-bold uppercase text-white">
                {getDayLabel(todayIndex)}
              </p>
            </div>
            <span
              className="ml-1 border border-tactical-accent/50 bg-tactical-accent/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-tactical-accent"
            >
              Ranked
            </span>
          </div>
        </div>

        {!run ? (
          <div className="panel-surface flex min-h-80 items-center justify-center font-mono text-sm text-tactical-400">
            Preparing challenge…
          </div>
        ) : run.completed ? (
          <section className="panel-surface overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-5 border-b border-white/10 px-5 py-6 sm:px-8">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-tactical-accent">
                  Operation complete
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-wider text-white">
                  {getOverallRank(run.score, run.timedOut)}
                </h2>
                {run.timedOut && (
                  <p className="mt-1 text-xs text-tactical-400">
                    Timeout recorded · maximum final rank capped at Diamond I
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-tactical-400">
                  Final MMR
                </p>
                <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-tactical-accent">
                  {run.score.toLocaleString()}
                </p>
                <p className="mt-1 font-mono text-xs text-tactical-400">
                  🔥 {run.streak} day streak
                </p>
              </div>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {puzzle.rounds.map((round, index) => {
                const result = run.rounds[index]
                const champions = championsForRound(index)
                const maxTier =
                  result?.answer?.tier === 'Champion' ||
                  (result?.answer &&
                    !round.answers.some((answer) => answer.tier === 'Champion') &&
                    result.answer.tier ===
                      champions[0]?.tier)

                return (
                  <div
                    className="grid gap-3 px-5 py-4 sm:grid-cols-[42px_1fr_auto] sm:items-center sm:px-8"
                    key={`${puzzle.id}-${index}`}
                  >
                    <span className="font-mono text-xs text-tactical-500">
                      0{index + 1}
                    </span>
                    <div>
                      <p className="text-sm text-white">{round.prompt}</p>
                      <p className="mt-1 text-xs text-tactical-400">
                        {result?.answer ? (
                          <span className="font-medium text-tactical-200">
                            {result.answer.name}
                          </span>
                        ) : (
                          <span className="text-rank-champion">Timed out</span>
                        )}
                        {result?.timedOut && (
                          <span className="ml-2 text-tactical-500">· 0 MMR</span>
                        )}
                      </p>
                      {!maxTier && champions.length > 0 && (
                        <p className="mt-2 text-[11px] text-tactical-500">
                          Top answer{champions.length > 1 ? 's' : ''}:{' '}
                          <span className="text-tactical-300">
                            {champions.map((answer) => answer.name).join(', ')}
                          </span>
                        </p>
                      )}
                    </div>
                    {result?.answer ? (
                      <span
                        className={`inline-flex w-fit border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${rankBadgeClasses[result.answer.tier]}`}
                      >
                        {result.answer.tier} · +{RANK_POINTS[result.answer.tier]}
                      </span>
                    ) : (
                      <span className="inline-flex w-fit border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-tactical-500">
                        No score
                      </span>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-5 py-5 sm:px-8">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-tactical-400">
                  Share card
                </p>
                <p className="mt-1 font-mono text-lg" aria-label="Round rank grid">
                  {run.rounds.map((result, index) => (
                    <span key={index}>{getShareSquare(result)}</span>
                  ))}
                </p>
                {shareFeedback && (
                  <p className="mt-1 text-xs text-tactical-400" role="status">
                    {shareFeedback}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="angled-button bg-tactical-accent px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.13em] text-tactical-950 transition hover:bg-white"
                  onClick={playAgain}
                  type="button"
                >
                  Play Again
                </button>
                <button
                  className="angled-button flex items-center gap-2 border border-white/15 bg-white/[0.04] px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.13em] text-white transition hover:bg-white/10"
                  onClick={copyResults}
                  type="button"
                >
                  <span aria-hidden="true">▣</span> Copy results
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_290px] sm:gap-5">
            <div className="panel-surface relative flex min-h-0 flex-col overflow-hidden sm:min-h-[450px]">
              <div className="hidden items-center justify-between border-b border-white/10 px-5 py-4 sm:flex sm:px-7">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-tactical-400">
                    {puzzle.title}
                  </p>
                  <p className="mt-1 font-display text-sm font-semibold uppercase tracking-wider text-white">
                    Round {currentRoundIndex + 1} <span className="text-tactical-500">/ 05</span>
                  </p>
                </div>
                <div
                  className={`timer-display flex min-w-[92px] items-center justify-center gap-2 border px-3 py-2 font-mono text-xl font-semibold tabular-nums ${
                    roundComplete
                      ? 'border-tactical-accent/40 bg-tactical-accent/10 text-tactical-accent'
                      : secondsLeft <= 8
                        ? 'border-rank-champion/50 bg-rank-champion/10 text-rank-champion'
                        : 'border-white/10 bg-black/20 text-white'
                  }`}
                  aria-label={
                    roundComplete ? 'Round complete' : `${secondsLeft} seconds remaining`
                  }
                  role={roundComplete ? 'status' : 'timer'}
                >
                  {roundComplete ? (
                    <span className="text-xs uppercase tracking-wider">Round complete</span>
                  ) : (
                    <>
                      <span className="text-[10px] text-current/70">TIME</span>
                      00:{String(secondsLeft).padStart(2, '0')}
                    </>
                  )}
                </div>
              </div>

              <div className="px-4 pt-3 sm:px-7 sm:pt-6">
                <div className="flex gap-2" aria-label={`Round ${currentRoundIndex + 1} of 5`}>
                  {puzzle.rounds.map((_, index) => (
                    <span
                      className={`h-1 flex-1 ${
                        index < currentRoundIndex ||
                        (index === currentRoundIndex && roundComplete)
                          ? 'bg-tactical-accent'
                          : index === currentRoundIndex
                            ? 'bg-white'
                            : 'bg-white/10'
                      }`}
                      key={index}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-start px-4 py-3 sm:justify-center sm:px-12 sm:py-10">
                <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.24em] text-tactical-accent sm:mb-3">
                  Identify the answer
                </p>
                <h2 className="max-w-2xl font-display text-xl font-semibold leading-tight text-white sm:text-[2.5rem]">
                  {currentRound?.prompt}
                </h2>
                <p className="mt-3 hidden max-w-lg text-sm leading-6 text-tactical-400 sm:block sm:mt-4">
                  Type your answer from memory. Wrong guesses can be retried until
                  the clock runs out.
                </p>

                {roundComplete && roundResult ? (
                  <div className="mt-4 max-w-xl sm:mt-8">
                    <div
                      className={`border p-5 sm:p-6 ${
                        roundResult.timedOut
                          ? 'border-rank-champion/50 bg-rank-champion/[0.06]'
                          : 'border-tactical-accent/30 bg-black/25'
                      }`}
                    >
                      {roundResult.timedOut ? (
                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-rank-champion">
                            Round result // Timeout
                          </p>
                          <p className="font-display text-xl font-bold text-rank-champion sm:text-2xl">
                            TIME EXPIRED — 0 MMR
                          </p>
                        </div>
                      ) : (
                        <>
                          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-tactical-accent">
                            Rank Sweep // Answer locked
                          </p>
                          <p className="mt-2 font-display text-2xl font-bold text-white">
                            {roundResult.answer?.name}
                          </p>
                        </>
                      )}

                      <div
                        aria-label={
                          isRevealing
                            ? 'Rank Sweep. Activate to skip to your result.'
                            : 'Rank Sweep'
                        }
                        aria-live={isRevealing ? 'off' : 'polite'}
                        className={`rank-sweep-track mx-auto mt-6 ${
                          isRevealing ? 'cursor-pointer' : ''
                        }`}
                        onClick={() => {
                          if (!isRevealing || !roundResult.answer) return
                          setRevealState((state) =>
                            state
                              ? {
                                  ...state,
                                  phase: 'landed',
                                  sweepStarted: true,
                                  activeTierIndex: targetTierIndex,
                                }
                              : state,
                          )
                        }}
                        onKeyDown={(event) => {
                          if (
                            isRevealing &&
                            (event.key === 'Enter' || event.key === ' ')
                          ) {
                            event.preventDefault()
                            setRevealState((state) =>
                              state
                                ? {
                                    ...state,
                                    phase: 'landed',
                                    sweepStarted: true,
                                    activeTierIndex: targetTierIndex,
                                  }
                                : state,
                            )
                          }
                        }}
                        role={isRevealing ? 'button' : 'group'}
                        tabIndex={isRevealing ? 0 : undefined}
                        style={{
                          '--sweep-duration': `${sweepDuration}ms`,
                        } as CSSProperties}
                      >
                        <span className="rank-sweep-line" />
                        <span
                          className={`rank-sweep-progress ${
                            roundResult.answer
                              ? rankColorClasses[roundResult.answer.tier]
                              : ''
                          }`}
                          style={{
                            width:
                              matchingReveal && revealState?.sweepStarted
                                ? `${(targetTierIndex / (rankTiers.length - 1)) * 83.334}%`
                                : '0%',
                          }}
                        />
                        {isRevealing && (
                          <span
                            aria-hidden="true"
                            className={`rank-sweep-indicator ${
                              roundResult.answer
                                ? rankColorClasses[roundResult.answer.tier]
                                : ''
                            }`}
                            style={{
                              left: `${8.333 + ((revealState?.activeTierIndex ?? 0) / (rankTiers.length - 1)) * 83.334}%`,
                              opacity: revealState?.sweepStarted ? 1 : 0,
                            }}
                          />
                        )}
                        {rankTiers.map((tier, index) => {
                          const isReached =
                            isRevealing &&
                            Boolean(revealState?.sweepStarted) &&
                            index <= (revealState?.activeTierIndex ?? 0)
                          const isLanded =
                            !isRevealing &&
                            !roundResult.timedOut &&
                            roundResult.answer?.tier === tier
                          const isPassed =
                            !isRevealing &&
                            !roundResult.timedOut &&
                            index < targetTierIndex

                          return (
                            <div
                              className={`rank-sweep-rank ${
                                isLanded
                                  ? 'opacity-100'
                                  : isReached
                                    ? index === revealState?.activeTierIndex
                                      ? 'scale-105 opacity-100'
                                      : 'opacity-60'
                                    : isPassed
                                      ? 'opacity-60'
                                      : 'grayscale opacity-30'
                              }`}
                              key={tier}
                            >
                              <span
                                className={`rank-sweep-logo ${rankColorClasses[tier]} ${
                                  isLanded ? 'rank-sweep-landed' : ''
                                }`}
                              >
                                <RankLogo tier={tier} />
                              </span>
                              <span className="mt-1 whitespace-nowrap font-mono text-[8px] font-semibold uppercase tracking-[0.04em] text-tactical-300 min-[380px]:text-[9px] sm:mt-2 sm:text-xs">
                                {tier}
                              </span>
                            </div>
                          )
                        })}
                      </div>

                      {roundResult.timedOut ? (
                        <div className="mt-5 border-t border-white/[0.08] pt-4">
                          <p className="text-sm text-tactical-400">
                            {puzzle.rounds[currentRoundIndex].answers.some(
                              (answer) => answer.tier === 'Champion',
                            )
                              ? 'Champion answer'
                              : 'Rarest answer'}
                            {championsForRound(currentRoundIndex).length > 1 ? 's' : ''}
                            :{' '}
                            <span className="font-medium text-white">
                              {championsForRound(currentRoundIndex)
                                .map((answer) => answer.name)
                                .join(', ')}
                            </span>
                          </p>
                        </div>
                      ) : isRevealing ? (
                        <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-tactical-500">
                          Sweeping // {rankTiers[revealState?.activeTierIndex ?? 0]}
                          <span className="sr-only">
                            {' '}Activate the track to reveal your result now.
                          </span>
                        </p>
                      ) : (
                        <div className="mt-5 animate-fade-in">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                            <span
                              className={`font-mono text-sm font-bold tabular-nums ${rankBadgeClasses[roundResult.answer!.tier].split(' ').at(-1)}`}
                            >
                              +{RANK_POINTS[roundResult.answer!.tier].toLocaleString()} MMR
                            </span>
                            <span className="font-mono text-xs text-tactical-400">
                              Total ·{' '}
                              <span className="font-semibold text-tactical-accent">
                                {scoreToDisplay.toLocaleString()} MMR
                              </span>
                            </span>
                          </div>
                          {roundResult.answer?.tier !== 'Champion' && (
                            <p className="mt-4 text-sm text-tactical-400">
                              {puzzle.rounds[currentRoundIndex].answers.some(
                                (answer) => answer.tier === 'Champion',
                              )
                                ? 'Champion answer'
                                : 'Rarest answer'}
                              {championsForRound(currentRoundIndex).length > 1 ? 's' : ''}
                              :{' '}
                              <span className="font-medium text-white">
                                {championsForRound(currentRoundIndex)
                                  .map((answer) => answer.name)
                                  .join(', ')}
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    {(!isRevealing || roundResult.timedOut) && (
                      <button
                        className={`angled-button mt-4 w-full px-6 py-4 font-display text-sm font-bold uppercase tracking-[0.15em] transition hover:bg-white ${
                          roundResult.timedOut
                            ? 'bg-rank-champion text-white'
                            : 'animate-fade-in bg-tactical-accent text-tactical-950'
                        }`}
                        onClick={() => continueRound(currentRoundIndex)}
                        type="button"
                      >
                        {currentRoundIndex === 4
                          ? 'View Final Rank →'
                          : 'Next Round →'}
                      </button>
                    )}
                  </div>
                ) : (
                  <form className="mt-3 max-w-xl sm:mt-8" onSubmit={handleGuessSubmit}>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-tactical-400 sm:mb-2" htmlFor="answer">
                      Your answer
                    </label>
                    <div
                      className={`flex border bg-tactical-950/70 transition ${
                        invalidGuess
                          ? 'animate-shake animate-flash border-rank-champion'
                          : 'border-white/15 focus-within:border-tactical-accent/70'
                      }`}
                    >
                      <input
                        autoComplete="off"
                        autoCapitalize="off"
                        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-display text-base text-white outline-none placeholder:text-tactical-600 sm:px-4 sm:py-4 sm:text-lg"
                        id="answer"
                        onChange={(event) => setGuess(event.target.value)}
                        placeholder="Enter your answer…"
                        spellCheck={false}
                        value={guess}
                      />
                      <button
                        className="m-1 bg-tactical-accent px-5 font-display text-sm font-bold uppercase tracking-[0.12em] text-tactical-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={secondsLeft <= 0}
                        type="submit"
                      >
                        Lock in
                      </button>
                    </div>
                    <p
                      aria-live="polite"
                      className={`mt-2 min-h-5 font-mono text-xs ${
                        invalidGuess ? 'text-rank-champion' : 'text-transparent'
                      }`}
                    >
                      Invalid answer — try again.
                    </p>
                  </form>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-3 font-mono text-[10px] uppercase tracking-[0.15em] text-tactical-500 sm:px-7">
                <span>Answers only · No hints</span>
                <span>Round value · Rank-based MMR</span>
              </div>
            </div>

            <aside className="panel-surface flex flex-col p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-tactical-400">
                    Field intel
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold uppercase tracking-wider text-white">
                    Rank ladder
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-tactical-500">PER ROUND</span>
              </div>
              <div className="space-y-2">
                {(
                  [
                    ['Champion', '+1,000'],
                    ['Diamond', '+750'],
                    ['Platinum', '+500'],
                    ['Gold', '+350'],
                    ['Silver', '+200'],
                    ['Bronze', '+100'],
                  ] as const
                ).map(([tier, points]) => (
                  <div
                    className="flex items-center justify-between border border-white/[0.06] bg-black/15 px-3 py-2.5"
                    key={tier}
                  >
                    <span
                      className={`font-display text-sm font-bold uppercase tracking-wider ${rankBadgeClasses[tier].split(' ').at(-1)}`}
                    >
                      {tier}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-tactical-300">
                      {points} MMR
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-auto border-t border-white/10 pt-5">
                <div className="flex items-end justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.17em] text-tactical-400">
                    Current score
                  </span>
                  <span className="font-mono text-xl font-semibold tabular-nums text-white">
                    {scoreToDisplay.toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 font-mono text-[10px] leading-5 text-tactical-500">
                  No speed bonus. Every second is yours to use.
                </p>
              </div>
            </aside>
          </section>
        )}

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-tactical-600">
          <span>Unofficial fan-made trivia · Not affiliated with Ubisoft</span>
          <span>Daily reset · {getDateForDay(todayIndex).toLocaleDateString()}</span>
        </footer>
          </>
        )}
      </main>

    </div>
  )
}

export default App
