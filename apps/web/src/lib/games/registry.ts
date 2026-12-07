import AnagramHost from './anagram/AnagramHost.svelte';
import AnagramPlayer from './anagram/AnagramPlayer.svelte';
import ClockHost from './clock/ClockHost.svelte';
import ClockPlayer from './clock/ClockPlayer.svelte';
import DoodleHost from './doodle/DoodleHost.svelte';
import DoodlePlayer from './doodle/DoodlePlayer.svelte';
import EmojiHost from './emoji/EmojiHost.svelte';
import EmojiPlayer from './emoji/EmojiPlayer.svelte';
import FakeItHost from './fakeit/FakeItHost.svelte';
import FakeItPlayer from './fakeit/FakeItPlayer.svelte';
import FindItHost from './findit/FindItHost.svelte';
import FindItPlayer from './findit/FindItPlayer.svelte';
import HangmanHost from './hangman/HangmanHost.svelte';
import HangmanPlayer from './hangman/HangmanPlayer.svelte';
import IcebreakersHost from './icebreakers/IcebreakersHost.svelte';
import IcebreakersPlayer from './icebreakers/IcebreakersPlayer.svelte';
import ImpostorHost from './impostor/ImpostorHost.svelte';
import ImpostorPlayer from './impostor/ImpostorPlayer.svelte';
import MathsHost from './maths/MathsHost.svelte';
import MathsPlayer from './maths/MathsPlayer.svelte';
import MemoryHost from './memory/MemoryHost.svelte';
import MemoryPlayer from './memory/MemoryPlayer.svelte';
import NpatHost from './npat/NpatHost.svelte';
import NpatPlayer from './npat/NpatPlayer.svelte';
import SameBrainHost from './samebrain/SameBrainHost.svelte';
import SameBrainPlayer from './samebrain/SameBrainPlayer.svelte';
import TriviaHost from './trivia/TriviaHost.svelte';
import TriviaPlayer from './trivia/TriviaPlayer.svelte';
import type { GameSetting, GameStream, GameUi } from './types';
import WitHost from './wit/WitHost.svelte';
import WitPlayer from './wit/WitPlayer.svelte';
import WordRaceHost from './wordrace/WordRaceHost.svelte';
import WordRacePlayer from './wordrace/WordRacePlayer.svelte';
import XoHost from './xo/XoHost.svelte';
import XoPlayer from './xo/XoPlayer.svelte';
import { t } from '$lib/i18n';

const s = t.games.settings;

/** Mix in AI-written content, so regulars don't know every answer. Off by default. */
const aiWritten: GameSetting = {
	key: 'ai',
	label: s.aiWritten,
	options: [0, 1],
	default: 0,
	labels: s.aiWrittenOptions,
	needsAi: true
};

/** Naija, Mix or Global content, for games with packs of each. Naija by default. */
const flavour: GameSetting = {
	key: 'flavour',
	label: s.flavour,
	options: [1, 2, 3],
	default: 1,
	labels: s.flavours
};

/** Screens and lobby settings for each game, by game id. */
export const gameUi: Record<string, GameUi> = {
	trivia: { Host: TriviaHost, Player: TriviaPlayer, settings: [] },
	icebreakers: {
		Host: IcebreakersHost,
		Player: IcebreakersPlayer,
		settings: [
			flavour,
			aiWritten,
			{ key: 'rounds', label: s.rounds, options: [1, 2, 3], default: 2 }
		]
	},
	wit: {
		Host: WitHost,
		Player: WitPlayer,
		settings: [flavour, { key: 'rounds', label: s.rounds, options: [1, 2], default: 2 }]
	},
	doodle: {
		Host: DoodleHost,
		Player: DoodlePlayer,
		settings: [
			{ key: 'rounds', label: s.rounds, options: [1, 2], default: 1 },
			{ key: 'drawSeconds', label: s.drawSeconds, options: [60, 75, 90], default: 75 }
		]
	},
	xo: {
		Host: XoHost,
		Player: XoPlayer,
		settings: [
			{ key: 'matches', label: s.matches, options: [3, 5, 7, 9], default: 5 },
			{ key: 'turnSeconds', label: s.turnSeconds, options: [5, 10, 15], default: 10 }
		],
		soloSettings: [
			{ key: 'botLevel', label: s.botLevel, options: [1, 2, 3], default: 2, labels: s.botLevels },
			{ key: 'matches', label: s.matches, options: [1, 3, 5], default: 3 },
			{ key: 'turnSeconds', label: s.turnSeconds, options: [10, 20, 30], default: 20 }
		]
	},
	wordrace: {
		Host: WordRaceHost,
		Player: WordRacePlayer,
		settings: [
			{ key: 'rounds', label: s.words, options: [1, 3, 5], default: 3 },
			{ key: 'secondsPerWord', label: s.secondsPerWord, options: [90, 120, 180], default: 120 }
		]
	},
	hangman: {
		Host: HangmanHost,
		Player: HangmanPlayer,
		settings: [
			{ key: 'rounds', label: s.words, options: [3, 5, 8], default: 5 },
			{ key: 'turnSeconds', label: s.turnSeconds, options: [10, 15, 20], default: 15 }
		],
		soloSettings: [
			{ key: 'rounds', label: s.words, options: [3, 5, 8], default: 5 },
			{ key: 'turnSeconds', label: s.turnSeconds, options: [15, 20, 30], default: 20 }
		]
	},
	emoji: {
		Host: EmojiHost,
		Player: EmojiPlayer,
		settings: [
			flavour,
			aiWritten,
			{ key: 'rounds', label: s.puzzles, options: [5, 8, 12], default: 8 },
			{ key: 'secondsPerPuzzle', label: s.secondsPerPuzzle, options: [30, 45, 60], default: 45 }
		]
	},
	maths: {
		Host: MathsHost,
		Player: MathsPlayer,
		settings: [
			{ key: 'level', label: s.level, options: [1, 2, 3], default: 1, labels: s.levels },
			{ key: 'rounds', label: s.sums, options: [5, 10, 15], default: 10 },
			{ key: 'secondsPerSum', label: s.secondsPerSum, options: [10, 20, 30], default: 20 }
		]
	},
	clock: {
		Host: ClockHost,
		Player: ClockPlayer,
		settings: [
			{ key: 'level', label: s.level, options: [1, 2, 3], default: 1, labels: s.clockLevels },
			{ key: 'rounds', label: s.rounds, options: [3, 5, 8], default: 5 }
		]
	},
	findit: {
		Host: FindItHost,
		Player: FindItPlayer,
		settings: [
			{ key: 'level', label: s.gridSize, options: [1, 2, 3], default: 1, labels: s.gridSizes },
			{ key: 'rounds', label: s.grids, options: [5, 8, 12], default: 8 },
			{ key: 'secondsPerGrid', label: s.secondsPerGrid, options: [10, 20, 30], default: 20 }
		]
	},
	anagram: {
		Host: AnagramHost,
		Player: AnagramPlayer,
		settings: [
			{ key: 'level', label: s.level, options: [1, 2, 3], default: 1, labels: s.wordLevels },
			{ key: 'rounds', label: s.words, options: [5, 8, 12], default: 8 },
			{ key: 'secondsPerWord', label: s.secondsPerWord, options: [30, 45, 60], default: 45 }
		]
	},
	memory: {
		Host: MemoryHost,
		Player: MemoryPlayer,
		settings: [
			{ key: 'level', label: s.level, options: [1, 2, 3], default: 1, labels: s.levels },
			{ key: 'rounds', label: s.rounds, options: [4, 6, 8], default: 6 }
		]
	},
	impostor: {
		Host: ImpostorHost,
		Player: ImpostorPlayer,
		settings: [
			flavour,
			{ key: 'rounds', label: s.rounds, options: [2, 3, 5], default: 3 },
			{ key: 'clueSeconds', label: s.clueSeconds, options: [25, 35, 50], default: 35 },
			{ key: 'voteSeconds', label: s.voteSeconds, options: [20, 30, 45], default: 30 }
		]
	},
	npat: {
		Host: NpatHost,
		Player: NpatPlayer,
		settings: [
			{ key: 'rounds', label: s.rounds, options: [3, 5, 8], default: 5 },
			{ key: 'writeSeconds', label: s.writeSeconds, options: [30, 45, 60], default: 45 },
			{ key: 'reviewSeconds', label: s.reviewSeconds, options: [20, 25, 40], default: 25 }
		]
	},
	samebrain: {
		Host: SameBrainHost,
		Player: SameBrainPlayer,
		settings: [
			flavour,
			{ key: 'rounds', label: s.rounds, options: [4, 6, 8], default: 6 },
			{ key: 'writeSeconds', label: s.writeSeconds, options: [20, 25, 40], default: 25 }
		]
	},
	fakeit: {
		Host: FakeItHost,
		Player: FakeItPlayer,
		settings: [
			flavour,
			{ key: 'rounds', label: s.rounds, options: [3, 5, 8], default: 5 },
			{ key: 'writeSeconds', label: s.writeSeconds, options: [30, 40, 60], default: 40 },
			{ key: 'voteSeconds', label: s.voteSeconds, options: [20, 25, 40], default: 25 }
		]
	}
};

/** For screens that never stream (solo trivia). */
export const noStream: GameStream = { snapshot: null, send() {}, subscribe: () => () => {} };
