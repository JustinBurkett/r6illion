export type RankTier =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Emerald'
  | 'Diamond'
  | 'Champion'

export interface PuzzleAnswer {
  name: string
  tier: RankTier
  aliases?: string[]
}

export interface PuzzleRound {
  prompt: string
  answers: PuzzleAnswer[]
}

export interface PuzzleBoard {
  id: string
  title: string
  rounds: [PuzzleRound, PuzzleRound, PuzzleRound, PuzzleRound, PuzzleRound]
}

const round = (prompt: string, answers: PuzzleAnswer[]): PuzzleRound => ({
  prompt,
  answers,
})

export const puzzles: PuzzleBoard[] = [
  {
    id: 'pathfinder-defenders',
    title: 'The Original Lineup',
    rounds: [
      round('Name a Defender from Year 0.', [
        { name: 'Jager', tier: 'Bronze' },
        { name: 'Bandit', tier: 'Bronze' },
        { name: 'Doc', tier: 'Bronze' },
        { name: 'Rook', tier: 'Bronze' },
        { name: 'Mute', tier: 'Silver' },
        { name: 'Smoke', tier: 'Silver' },
        { name: 'Pulse', tier: 'Silver' },
        { name: 'Castle', tier: 'Silver' },
        { name: 'Kapkan', tier: 'Gold' },
        { name: 'Tachanka', tier: 'Emerald' },
      ]),
      round(
        'Name a semi-automatic pistol.',
        [
          { name: 'Buck', tier: 'Bronze' },
          { name: 'Zero', tier: 'Bronze' },
          { name: 'Fuze', tier: 'Silver' },
          { name: 'Ying', tier: 'Silver' },
          { name: 'Finka', tier: 'Gold' },
          { name: 'Lion', tier: 'Gold' },
          { name: 'Capitão', tier: 'Emerald', aliases: ['Capitao'] },
          { name: 'Amaru', tier: 'Emerald' },
          { name: 'Grim', tier: 'Diamond' },
          { name: 'Brava', tier: 'Diamond' },
          { name: 'Nøkk', tier: 'Champion', aliases: ['Nokk'] },
          { name: 'Sens', tier: 'Champion' },
        ],
      ),
      round(
        'Name a Rainbow Six Siege map that has NEVER been in the Ranked playlist.',
        [
          { name: 'House', tier: 'Bronze' },
          { name: 'Presidential Plane', tier: 'Bronze', aliases: ['Plane'] },
          { name: 'Tower', tier: 'Silver' },
          { name: 'Bartlett University', tier: 'Gold', aliases: ['Bartlett U'] },
          { name: 'Stadium Alpha', tier: 'Emerald' },
          { name: 'Stadium Bravo', tier: 'Diamond' },
          { name: 'Close Quarter', tier: 'Champion' },
        ],
      ),
      round(
        'Name an Operator whose primary gadget involves fire or incendiary damage.',
        [
          { name: 'Tachanka', tier: 'Bronze' },
          { name: 'Capitão', tier: 'Silver', aliases: ['Capitao'] },
          { name: 'Goyo', tier: 'Gold' },
          { name: 'Noor', tier: 'Emerald' },
          { name: 'Maverick', tier: 'Champion' },
        ],
      ),
      round(
        'Name a current player on G2 or Falcons.',
        [
          { name: 'Stompn', tier: 'Bronze',  },
          { name: 'Likefac', tier: 'Silver',  },
          { name: 'Shaiiko', tier: 'Silver',  },
          { name: 'Benjamaster', tier: 'Gold', },
          { name: 'Jume', tier: 'Gold',  },
          { name: 'Doki', tier: 'Emerald',  },
          { name: 'Alem4o', tier: 'Diamond', aliases: ['Alemao'],  },
          { name: 'BriD', tier: 'Diamond',  },
          { name: 'Yuzus', tier: 'Champion', },
        ],
      ),
    ],
  },
]
