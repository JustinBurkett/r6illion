export type RankTier =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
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
      round('Name an attacker', [
        { name: 'Ash', tier: 'Bronze' },
        { name: 'Sledge', tier: 'Bronze' },
        { name: 'Thermite', aliases: ['therm'], tier: 'Bronze' },
        { name: 'Ace', tier: 'Bronze' },
        { name: 'Buck', tier: 'Bronze' },
        { name: 'Thatcher', aliases: ['thatch'], tier: 'Bronze' },
        { name: 'Twitch', tier: 'Bronze' },
        { name: 'Montagne', aliases: ['monty'], tier: 'Silver' },
        { name: 'Blitz', tier: 'Silver' },
        { name: 'Fuze', tier: 'Silver' },
        { name: 'Hibana', tier: 'Silver' },
        { name: 'Dokkaebi', aliases: ['dokk', 'dokki'], tier: 'Silver' },
        { name: 'Jackal', tier: 'Silver' },
        { name: 'Zofia', aliases: ['zof'], tier: 'Silver' },
        { name: 'IQ', tier: 'Gold' },
        { name: 'Glaz', tier: 'Gold' },
        { name: 'Blackbeard', aliases: ['bb'], tier: 'Gold' },
        { name: 'Ying', tier: 'Gold' },
        { name: 'Lion', tier: 'Gold' },
        { name: 'Finka', tier: 'Gold' },
        { name: 'Maverick', aliases: ['mav'], tier: 'Gold' },
        { name: 'Nomad', tier: 'Gold' },
        { name: 'Capitão', aliases: ['capitao', 'cap'], tier: 'Platinum' },
        { name: 'Iana', tier: 'Platinum' },
        { name: 'Zero', aliases: ['sam fisher'], tier: 'Platinum' },
        { name: 'Flores', tier: 'Platinum' },
        { name: 'Osa', tier: 'Platinum' },
        { name: 'Ram', tier: 'Platinum' },
        { name: 'Deimos', tier: 'Platinum' },
        { name: 'Amaru', tier: 'Diamond' },
        { name: 'Kali', tier: 'Diamond' },
        { name: 'Nøkk', aliases: ['nokk'], tier: 'Diamond' },
        { name: 'Brava', tier: 'Diamond' },
        { name: 'Grim', tier: 'Diamond' },
        { name: 'Solid Snake', aliases: ['snake'], tier: 'Diamond' },
        { name: 'Sens', tier: 'Champion' },
        { name: 'Gridlock', tier: 'Champion' },
        { name: 'Striker', tier: 'Champion' },
        { name: 'Rauora', tier: 'Champion' },
      ]),
      round(
        'Name a semi-automatic pistol. (rarity is based on number of operators that have it)',
        [
          { name: '5.7 USG', aliases: ['5.7', '57', '57 usg', 'five seven', 'fiveseven'], tier: 'Bronze' },
        { name: 'P226 MK 25', aliases: ['p226', 'p226 mk25', 'mk 25', 'mk25'], tier: 'Bronze' },
        { name: 'P9', aliases: ['p 9'], tier: 'Bronze' },
        { name: 'PMM', aliases: ['makarov'], tier: 'Bronze' },
        { name: 'GSh-18', aliases: ['gsh18', 'gsh 18', 'gsh'], tier: 'Bronze' },
        { name: 'P12', aliases: ['p 12'], tier: 'Silver' },
        { name: 'LFP586', aliases: ['revolver', 'lfp'], tier: 'Silver' },
        { name: 'P229', aliases: ['p 229'], tier: 'Silver' },
        { name: 'Baliff 410', aliases: ['baliff'], tier: 'Gold'},
        { name: 'M45 MEUSOC', aliases: ['m45', 'meusoc', 'm 45'], tier: 'Gold' },
        { name: 'MK1 9mm', aliases: ['mk1', 'mk 1', 'mk1 9', 'hi power', 'hipower'], tier: 'Gold' },
        { name: 'USP40', aliases: ['usp 40', 'usp', 'usp .40'], tier: 'Gold' },
        { name: 'D-50', aliases: ['d50', 'd 50', 'deagle', 'desert eagle'], tier: 'Platinum' },
        { name: 'PRB92', aliases: ['prb 92', 'prb'], tier: 'Platinum' },
        { name: 'Q-929', aliases: ['q929', 'q 929'], tier: 'Platinum' },
        { name: 'Keratos .357', aliases: ['keratos'], tier: 'Platinum' },
        { name: 'RG15', aliases: ['rg 15', 'rg-15'], tier: 'Platinum' },
        { name: '1911 TACOPS', aliases: ['1911', 'tacops', 'm1911'], tier: 'Platinum' },
        { name: 'SDP 9mm', aliases: ['sdp', 'sdp 9'], tier: 'Platinum' },
        { name: 'P-10C', aliases: ['p10c', 'p10 c', 'p-10 c'], tier: 'Platinum' },
        { name: '.44 Mag Semi-Auto', aliases: ['44 mag', '44 mag semi auto', '44 semi auto', '44 magnum', 'automag'], tier: 'Diamond' },
        { name: '.44 Vendetta', aliases: ['44 vendetta', 'vendetta'], tier: 'Diamond' },
        { name: 'Luison', aliases: ['cav pistol', 'caveira pistol'], tier: 'Champion' },
        { name: 'Tacit .45', aliases: ['tacit 45', 'tacit', 'tacit45'], tier: 'Champion' },
      ],
      ),
      round(
        'Name a Rainbow Six Siege map that is located in Europe.',
        [
          { name: 'Clubhouse', aliases: ['club house'], tier: 'Bronze' },
        { name: 'Chalet', tier: 'Bronze' },
        { name: 'Coastline', tier: 'Bronze' },
        { name: 'Villa', tier: 'Silver' },
        { name: 'Kafe Dostoyevsky', aliases: ['kafe', 'cafe', 'cafe dostoyevsky'], tier: 'Silver' },
        { name: 'Kanal', tier: 'Gold' },
        { name: 'Emerald Plains', aliases: ['emerald', 'ep'], tier: 'Gold' },
        { name: 'Hereford Base', aliases: ['hereford'], tier: 'Platinum' },
        { name: 'Presidential Plane', aliases: ['plane'], tier: 'Platinum' },
        { name: 'Lair', tier: 'Diamond' },
        { name: 'Stadium Bravo', aliases: ['bravo', 'stadium'], tier: 'Diamond' },
        { name: 'Stadium Alpha', aliases: ['alpha'], tier: 'Champion' },
        { name: 'Close Quarter', aliases: ['close quarters', 'cq'], tier: 'Champion' }
        ],
      ),
      round(
        'Name an Operator whose primary gadget involves fire or incendiary damage.',
        [
          { name: 'Tachanka', aliases: ['chanka', 'lord'], tier: 'Bronze' },
        { name: 'Goyo', tier: 'Silver' },
        { name: 'Capitão', aliases: ['capitao', 'cap'], tier: 'Gold' },
        { name: 'Maverick', aliases: ['mav'], tier: 'Diamond' },
        { name: 'Noor', tier: 'Champion' },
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
          { name: 'Doki', tier: 'Platinum',  },
          { name: 'Alem4o', tier: 'Platinum', aliases: ['Alemao'],  },
          { name: 'Solotov', tier: 'Diamond',  },
          { name: 'BriD', tier: 'Diamond',  },
          { name: 'Yuzus', tier: 'Champion', },
        ],
      ),
    ],
  },
]
