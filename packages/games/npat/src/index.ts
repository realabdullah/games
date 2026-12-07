import { censorText } from '@games/content';
import {
	addPoints,
	admitPlayer,
	defineGame,
	isController,
	normalize,
	rankPlayers,
	type Actor,
	type GameContext,
	type GamePlayer,
	type LeaderboardEntry
} from '@games/engine';

/**
 * Name, Place, Animal, Thing. One letter, five categories. Unique valid answers
 * score 100, shared answers score 50, and players can challenge dubious entries.
 */

export const INTRO_MS = 4_000;
export const RESULT_MS = 8_000;
export const MAX_ANSWER_LENGTH = 32;
export const UNIQUE_POINTS = 100;
export const SHARED_POINTS = 50;

export const CATEGORIES = ['Name', 'Place', 'Animal', 'Food', 'Thing'] as const;
export const LETTERS = [
	'A',
	'B',
	'C',
	'D',
	'E',
	'F',
	'G',
	'H',
	'I',
	'J',
	'K',
	'L',
	'M',
	'N',
	'O',
	'P',
	'R',
	'S',
	'T',
	'W'
] as const;

export interface NpatConfig {
	rounds: number;
	writeSeconds: number;
	reviewSeconds: number;
	familyFilter: boolean;
}

type Phase = 'intro' | 'write' | 'review' | 'result' | 'final';

export interface NpatEntry {
	player: GamePlayer;
	text: string;
	validLetter: boolean;
	rejected: boolean;
	flags: number;
	flaggedByYou: boolean;
	points: number;
}

export interface NpatCategoryResult {
	category: string;
	entries: NpatEntry[];
}

export interface NpatState {
	phase: Phase;
	players: GamePlayer[];
	letters: string[];
	round: number;
	config: NpatConfig;
	phaseEndsAt: number;
	/** answers[playerId] = 5 trimmed strings */
	answers: Record<string, string[]>;
	/** flags[`${category}:${targetId}`] = array of flagger player ids */
	flags: Record<string, string[]>;
	ready: Record<string, boolean>;
	scores: Record<string, number>;
	lastPoints: Record<string, number>;
	active: string[];
}

export type NpatAction =
	| { type: 'submit'; answers: string[] }
	| { type: 'flag'; targetId: string; category: number }
	| { type: 'ready' }
	| { type: 'next' };

export interface NpatView {
	phase: Phase;
	round: number;
	rounds: number;
	letter: string | null;
	categories: readonly string[];
	endsAt: number;
	durationMs: number;
	doneCount: number;
	expectedCount: number;
	review: NpatCategoryResult[];
	you: {
		submitted: boolean;
		myAnswers: string[];
		ready: boolean;
		points: number;
		score: number;
		rank: number | null;
	} | null;
	leaderboard: LeaderboardEntry[];
}

export const npat = defineGame<NpatState, NpatAction, NpatConfig, null, NpatView>({
	meta: {
		id: 'npat',
		name: 'Name, Place, Animal, Thing',
		tagline: 'One letter, five categories. Unique answers score double.',
		tags: ['creative', 'fun'],
		modes: ['party', 'online'],
		players: { min: 2, max: 12 },
		audience: false,
		durationMin: 10
	},

	defaultConfig: { rounds: 5, writeSeconds: 45, reviewSeconds: 25, familyFilter: true },

	setup({ config, players }, ctx) {
		return {
			phase: 'intro',
			players,
			letters: ctx.rng.shuffle([...LETTERS]).slice(0, config.rounds),
			round: 0,
			config,
			phaseEndsAt: ctx.now + INTRO_MS,
			answers: {},
			flags: {},
			ready: {},
			scores: Object.fromEntries(players.map((p) => [p.id, 0])),
			lastPoints: {},
			active: players.map((p) => p.id)
		};
	},

	parseAction(raw) {
		if (typeof raw !== 'object' || raw === null) return null;
		const a = raw as Record<string, unknown>;
		if (a.type === 'next') return { type: 'next' };
		if (a.type === 'ready') return { type: 'ready' };
		if (
			a.type === 'submit' &&
			Array.isArray(a.answers) &&
			a.answers.length === CATEGORIES.length &&
			a.answers.every((x) => typeof x === 'string')
		) {
			return { type: 'submit', answers: a.answers as string[] };
		}
		if (
			a.type === 'flag' &&
			typeof a.targetId === 'string' &&
			Number.isInteger(a.category) &&
			(a.category as number) >= 0 &&
			(a.category as number) < CATEGORIES.length
		) {
			return { type: 'flag', targetId: a.targetId, category: a.category as number };
		}
		return null;
	},

	reduce(state, action, actor, ctx) {
		switch (action.type) {
			case 'tick':
				return ctx.now >= state.phaseEndsAt ? advance(state, ctx) : state;
			case 'join':
				return admitPlayer(state, action.player, ctx);
			case 'roster':
				return maybeFinishEarly({ ...state, active: [...ctx.active] }, ctx);
			case 'next':
				return isController(actor) && state.phase !== 'final' ? advance(state, ctx) : state;
			case 'submit':
				return submitAnswers(state, action.answers, actor, ctx);
			case 'flag':
				return toggleFlag(state, action.targetId, action.category, actor, ctx);
			case 'ready':
				return markReady(state, actor, ctx);
		}
	},

	view(state, viewer) {
		const ranked = rankPlayers(state.players, state.scores, state.lastPoints);
		const playing = viewer.kind === 'player' && state.players.some((p) => p.id === viewer.playerId);
		const letter = state.letters[state.round] ?? null;
		const viewerId = playing ? viewer.playerId : null;

		let you: NpatView['you'] = null;
		if (playing) {
			const id = viewer.playerId;
			you = {
				submitted: id in state.answers,
				myAnswers: state.answers[id] ?? CATEGORIES.map(() => ''),
				ready: !!state.ready[id],
				points: state.phase === 'result' ? (state.lastPoints[id] ?? 0) : 0,
				score: state.scores[id] ?? 0,
				rank: ranked.find((e) => e.id === id)?.rank ?? null
			};
		}

		const present = new Set(state.active);
		const expectedCount = state.players.filter((p) => present.has(p.id)).length;
		const doneCount =
			state.phase === 'write'
				? Object.keys(state.answers).filter((id) => present.has(id)).length
				: Object.keys(state.ready).filter((id) => present.has(id) && state.ready[id]).length;

		const showReview = state.phase === 'review' || state.phase === 'result';

		return {
			phase: state.phase,
			round: state.round,
			rounds: state.letters.length || state.config.rounds,
			letter: state.phase === 'intro' || state.phase === 'final' ? null : letter,
			categories: CATEGORIES,
			endsAt: state.phaseEndsAt,
			durationMs: phaseDuration(state),
			doneCount,
			expectedCount,
			review: showReview ? buildCategoryResults(state, viewerId) : [],
			you,
			leaderboard: state.phase === 'result' || state.phase === 'final' ? ranked : []
		};
	},

	nextDeadline(state) {
		return state.phase === 'final' ? null : state.phaseEndsAt;
	},

	shiftTime(state, ms) {
		return { ...state, phaseEndsAt: state.phaseEndsAt + ms };
	},

	isOver(state) {
		return state.phase === 'final';
	}
});

// ---------- helpers ----------

export function matchesLetter(answer: string, letter: string): boolean {
	const norm = normalize(answer);
	return norm.length > 0 && norm.startsWith(letter.toLowerCase());
}

function flagKey(category: number, targetId: string): string {
	return `${category}:${targetId}`;
}

function isRejected(state: NpatState, category: number, targetId: string): boolean {
	const flaggers = state.flags[flagKey(category, targetId)] ?? [];
	if (flaggers.length === 0) return false;
	const others = state.players.filter((p) => state.active.includes(p.id) && p.id !== targetId).length;
	return others > 0 && flaggers.length > others / 2;
}

function buildCategoryResults(state: NpatState, viewerId: string | null): NpatCategoryResult[] {
	const letter = state.letters[state.round] ?? '';
	return CATEGORIES.map((category, ci) => {
		const validNorms = new Map<string, number>();
		const rawEntries = state.players.flatMap((player) => {
			const text = state.answers[player.id]?.[ci] ?? '';
			if (!text) return [];
			const validLetter = matchesLetter(text, letter);
			const rejected = validLetter && isRejected(state, ci, player.id);
			if (validLetter && !rejected) {
				const norm = normalize(text);
				validNorms.set(norm, (validNorms.get(norm) ?? 0) + 1);
			}
			const flaggers = state.flags[flagKey(ci, player.id)] ?? [];
			return [
				{
					player,
					text,
					validLetter,
					rejected,
					flags: flaggers.length,
					flaggedByYou: viewerId ? flaggers.includes(viewerId) : false,
					points: 0
				}
			];
		});

		const entries = rawEntries.map((entry) => {
			if (!entry.validLetter || entry.rejected) return entry;
			const count = validNorms.get(normalize(entry.text)) ?? 1;
			return { ...entry, points: count > 1 ? SHARED_POINTS : UNIQUE_POINTS };
		});

		return { category, entries };
	});
}

// ---------- transitions ----------

function advance(state: NpatState, ctx: GameContext): NpatState {
	switch (state.phase) {
		case 'intro':
			return startRound(state, 0, ctx);
		case 'write':
			return startReview(state, ctx);
		case 'review':
			return showResult(state, ctx);
		case 'result':
			return state.round + 1 < state.letters.length
				? startRound(state, state.round + 1, ctx)
				: finish(state, ctx);
		case 'final':
			return state;
	}
}

function startRound(state: NpatState, round: number, ctx: GameContext): NpatState {
	if (!state.letters[round]) return finish(state, ctx);
	return {
		...state,
		phase: 'write',
		round,
		answers: {},
		flags: {},
		ready: {},
		lastPoints: {},
		phaseEndsAt: ctx.now + state.config.writeSeconds * 1000
	};
}

function startReview(state: NpatState, ctx: GameContext): NpatState {
	const letter = state.letters[state.round] ?? '';
	const hasAnyValid = Object.values(state.answers).some((list) =>
		list.some((ans) => matchesLetter(ans, letter))
	);
	if (!hasAnyValid) return showResult(state, ctx);
	return {
		...state,
		phase: 'review',
		flags: {},
		ready: {},
		phaseEndsAt: ctx.now + state.config.reviewSeconds * 1000
	};
}

function showResult(state: NpatState, ctx: GameContext): NpatState {
	const points = Object.fromEntries(state.players.map((p) => [p.id, 0]));
	for (const cat of buildCategoryResults(state, null)) {
		for (const entry of cat.entries) {
			points[entry.player.id] = (points[entry.player.id] ?? 0) + entry.points;
		}
	}
	return {
		...state,
		phase: 'result',
		scores: addPoints(state.scores, points),
		lastPoints: points,
		phaseEndsAt: ctx.now + RESULT_MS
	};
}

function finish(state: NpatState, ctx: GameContext): NpatState {
	return { ...state, phase: 'final', phaseEndsAt: ctx.now };
}

function submitAnswers(
	state: NpatState,
	rawAnswers: string[],
	actor: Actor,
	ctx: GameContext
): NpatState {
	if (state.phase !== 'write' || ctx.now >= state.phaseEndsAt || actor.kind !== 'player')
		return state;
	const id = actor.playerId;
	if (!state.players.some((p) => p.id === id) || id in state.answers) return state;

	const cleaned = rawAnswers.map((raw) => {
		let text = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_ANSWER_LENGTH);
		if (text && state.config.familyFilter) text = censorText(text);
		return text;
	});

	return maybeFinishEarly({ ...state, answers: { ...state.answers, [id]: cleaned } }, ctx);
}

function toggleFlag(
	state: NpatState,
	targetId: string,
	category: number,
	actor: Actor,
	ctx: GameContext
): NpatState {
	if (state.phase !== 'review' || ctx.now >= state.phaseEndsAt || actor.kind !== 'player')
		return state;
	const id = actor.playerId;
	if (id === targetId || !state.players.some((p) => p.id === id)) return state;
	const letter = state.letters[state.round] ?? '';
	const targetAnswer = state.answers[targetId]?.[category] ?? '';
	if (!matchesLetter(targetAnswer, letter)) return state;

	const key = flagKey(category, targetId);
	const current = state.flags[key] ?? [];
	const nextFlags = current.includes(id) ? current.filter((f) => f !== id) : [...current, id];
	return { ...state, flags: { ...state.flags, [key]: nextFlags } };
}

function markReady(state: NpatState, actor: Actor, ctx: GameContext): NpatState {
	if (state.phase !== 'review' || ctx.now >= state.phaseEndsAt || actor.kind !== 'player')
		return state;
	const id = actor.playerId;
	if (!state.players.some((p) => p.id === id) || state.ready[id]) return state;
	return maybeFinishEarly({ ...state, ready: { ...state.ready, [id]: true } }, ctx);
}

function maybeFinishEarly(state: NpatState, ctx: GameContext): NpatState {
	const present = state.players.filter((p) => state.active.includes(p.id));
	if (state.phase === 'write') {
		if (present.length === 0 || present.every((p) => p.id in state.answers)) {
			return startReview(state, ctx);
		}
	}
	if (state.phase === 'review') {
		if (present.length === 0 || present.every((p) => state.ready[p.id])) {
			return showResult(state, ctx);
		}
	}
	return state;
}

function phaseDuration(state: NpatState): number {
	switch (state.phase) {
		case 'intro':
			return INTRO_MS;
		case 'write':
			return state.config.writeSeconds * 1000;
		case 'review':
			return state.config.reviewSeconds * 1000;
		case 'result':
			return RESULT_MS;
		case 'final':
			return 0;
	}
}
