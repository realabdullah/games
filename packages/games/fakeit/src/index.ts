import { censorText, type FakeItPack, type FakeItPrompt } from '@games/content';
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
 * Fake It. Host shows an obscure true fact with a blank. Everyone writes a
 * believable lie, then everyone picks from the mixed lies + the real answer.
 */

export const INTRO_MS = 4_000;
export const RESULT_MS = 8_000;
export const MAX_LIE_LENGTH = 60;
export const TRUTH_POINTS = 200;
export const FOOLED_POINTS = 100;

export interface FakeItConfig {
	rounds: number;
	writeSeconds: number;
	voteSeconds: number;
	familyFilter: boolean;
}

type Phase = 'intro' | 'write' | 'vote' | 'result' | 'final';

interface StoredOption {
	id: string;
	text: string;
	isTruth: boolean;
	authors: string[];
}

export interface FakeItState {
	phase: Phase;
	players: GamePlayer[];
	items: FakeItPrompt[];
	round: number;
	config: FakeItConfig;
	phaseEndsAt: number;
	lies: Record<string, string>;
	matchedTruth: Record<string, boolean>;
	options: StoredOption[];
	votes: Record<string, string>;
	audienceVotes: Record<string, string>;
	scores: Record<string, number>;
	lastPoints: Record<string, number>;
	active: string[];
}

export type FakeItAction =
	| { type: 'lie'; text: string }
	| { type: 'vote'; optionId: string }
	| { type: 'next' };

export interface FakeItVoteOption {
	id: string;
	text: string;
	isYours: boolean;
}

export interface FakeItRevealOption {
	id: string;
	text: string;
	isTruth: boolean;
	authors: GamePlayer[];
	voters: GamePlayer[];
}

export interface FakeItView {
	phase: Phase;
	round: number;
	rounds: number;
	category: string | null;
	prompt: string | null;
	endsAt: number;
	durationMs: number;
	doneCount: number;
	expectedCount: number;
	options: FakeItVoteOption[];
	reveal: FakeItRevealOption[];
	you: {
		submitted: boolean;
		myLie: string | null;
		matchedTruth: boolean;
		vote: string | null;
		points: number;
		score: number;
		rank: number | null;
	} | null;
	leaderboard: LeaderboardEntry[];
}

export const fakeIt = defineGame<FakeItState, FakeItAction, FakeItConfig, FakeItPack, FakeItView>({
	meta: {
		id: 'fakeit',
		name: 'Fake It',
		tagline: 'Write a believable lie. Spot the real answer.',
		tags: ['creative', 'learning', 'fun'],
		modes: ['party', 'online'],
		players: { min: 3, max: 12 },
		audience: true,
		durationMin: 12
	},

	defaultConfig: { rounds: 5, writeSeconds: 40, voteSeconds: 25, familyFilter: true },

	setup({ config, players, content }, ctx) {
		return {
			phase: 'intro',
			players,
			items: ctx.rng.shuffle(content.items).slice(0, config.rounds),
			round: 0,
			config,
			phaseEndsAt: ctx.now + INTRO_MS,
			lies: {},
			matchedTruth: {},
			options: [],
			votes: {},
			audienceVotes: {},
			scores: Object.fromEntries(players.map((p) => [p.id, 0])),
			lastPoints: {},
			active: players.map((p) => p.id)
		};
	},

	parseAction(raw) {
		if (typeof raw !== 'object' || raw === null) return null;
		const a = raw as Record<string, unknown>;
		if (a.type === 'next') return { type: 'next' };
		if (a.type === 'lie' && typeof a.text === 'string') return { type: 'lie', text: a.text };
		if (a.type === 'vote' && typeof a.optionId === 'string') {
			return { type: 'vote', optionId: a.optionId };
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
			case 'lie':
				return submitLie(state, action.text, actor, ctx);
			case 'vote':
				return submitVote(state, action.optionId, actor, ctx);
		}
	},

	view(state, viewer) {
		const ranked = rankPlayers(state.players, state.scores, state.lastPoints);
		const playing = viewer.kind === 'player' && state.players.some((p) => p.id === viewer.playerId);
		const item = state.items[state.round] ?? null;
		const showPrompt =
			state.phase === 'write' || state.phase === 'vote' || state.phase === 'result';

		let you: FakeItView['you'] = null;
		if (playing) {
			const id = viewer.playerId;
			you = {
				submitted: id in state.lies,
				myLie: state.lies[id] ?? null,
				matchedTruth: !!state.matchedTruth[id],
				vote: state.votes[id] ?? null,
				points: state.phase === 'result' ? (state.lastPoints[id] ?? 0) : 0,
				score: state.scores[id] ?? 0,
				rank: ranked.find((e) => e.id === id)?.rank ?? null
			};
		} else if (viewer.kind === 'audience') {
			you = {
				submitted: false,
				myLie: null,
				matchedTruth: false,
				vote: state.audienceVotes[viewer.audienceId] ?? null,
				points: 0,
				score: 0,
				rank: null
			};
		}

		const present = new Set(state.active);
		const expectedCount = state.players.filter((p) => present.has(p.id)).length;
		const doneCount =
			state.phase === 'write'
				? Object.keys(state.lies).filter((id) => present.has(id)).length
				: Object.keys(state.votes).filter((id) => present.has(id)).length;

		const playerById = new Map(state.players.map((p) => [p.id, p]));
		const reveal: FakeItRevealOption[] =
			state.phase === 'result'
				? state.options.map((o) => ({
						id: o.id,
						text: o.text,
						isTruth: o.isTruth,
						authors: o.authors.map((id) => playerById.get(id)).filter((p): p is GamePlayer => !!p),
						voters: Object.entries(state.votes)
							.filter(([, oid]) => oid === o.id)
							.map(([pid]) => playerById.get(pid))
							.filter((p): p is GamePlayer => !!p)
					}))
				: [];

		return {
			phase: state.phase,
			round: state.round,
			rounds: state.items.length || state.config.rounds,
			category: showPrompt && item ? item.category : null,
			prompt: showPrompt && item ? item.prompt : null,
			endsAt: state.phaseEndsAt,
			durationMs: phaseDuration(state),
			doneCount,
			expectedCount,
			options:
				state.phase === 'vote'
					? state.options.map((o) => ({
							id: o.id,
							text: o.text,
							isYours: playing && o.authors.includes(viewer.playerId)
						}))
					: [],
			reveal,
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

function isTruthMatch(text: string, item: FakeItPrompt): boolean {
	const norm = normalize(text);
	if (!norm) return false;
	return [item.answer, ...(item.also ?? [])].some((a) => normalize(a) === norm);
}

// ---------- transitions ----------

function advance(state: FakeItState, ctx: GameContext): FakeItState {
	switch (state.phase) {
		case 'intro':
			return startRound(state, 0, ctx);
		case 'write':
			return startVote(state, ctx);
		case 'vote':
			return showResult(state, ctx);
		case 'result':
			return state.round + 1 < state.items.length
				? startRound(state, state.round + 1, ctx)
				: finish(state, ctx);
		case 'final':
			return state;
	}
}

function startRound(state: FakeItState, round: number, ctx: GameContext): FakeItState {
	if (!state.items[round]) return finish(state, ctx);
	return {
		...state,
		phase: 'write',
		round,
		lies: {},
		matchedTruth: {},
		options: [],
		votes: {},
		audienceVotes: {},
		lastPoints: {},
		phaseEndsAt: ctx.now + state.config.writeSeconds * 1000
	};
}

function startVote(state: FakeItState, ctx: GameContext): FakeItState {
	const item = state.items[state.round];
	if (!item) return finish(state, ctx);

	const merged = new Map<string, { text: string; authors: string[] }>();
	for (const player of state.players) {
		const lie = state.lies[player.id];
		if (!lie) continue;
		const key = normalize(lie);
		if (!key) continue;
		const entry = merged.get(key) ?? { text: lie, authors: [] };
		entry.authors.push(player.id);
		merged.set(key, entry);
	}

	const rawOptions: Omit<StoredOption, 'id'>[] = [
		{ text: item.answer, isTruth: true, authors: [] },
		...[...merged.values()].map((m) => ({ text: m.text, isTruth: false, authors: m.authors }))
	];

	const shuffled = ctx.rng.shuffle(rawOptions).map((o, i) => ({ ...o, id: `o${i}` }));
	const next: FakeItState = {
		...state,
		phase: 'vote',
		options: shuffled,
		votes: {},
		audienceVotes: {},
		phaseEndsAt: ctx.now + state.config.voteSeconds * 1000
	};
	return merged.size === 0 ? showResult(next, ctx) : next;
}

function showResult(state: FakeItState, ctx: GameContext): FakeItState {
	const points = Object.fromEntries(state.players.map((p) => [p.id, 0]));
	const optionById = new Map(state.options.map((o) => [o.id, o]));

	for (const [voterId, optionId] of Object.entries(state.votes)) {
		const option = optionById.get(optionId);
		if (!option) continue;
		if (option.isTruth) {
			points[voterId] = (points[voterId] ?? 0) + TRUTH_POINTS;
		} else {
			for (const authorId of option.authors) {
				if (authorId !== voterId) {
					points[authorId] = (points[authorId] ?? 0) + FOOLED_POINTS;
				}
			}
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

function finish(state: FakeItState, ctx: GameContext): FakeItState {
	return { ...state, phase: 'final', phaseEndsAt: ctx.now };
}

function submitLie(
	state: FakeItState,
	raw: string,
	actor: Actor,
	ctx: GameContext
): FakeItState {
	if (state.phase !== 'write' || ctx.now >= state.phaseEndsAt || actor.kind !== 'player')
		return state;
	const id = actor.playerId;
	const item = state.items[state.round];
	if (!item || !state.players.some((p) => p.id === id) || id in state.lies) return state;

	let text = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_LIE_LENGTH);
	if (!text || !normalize(text)) return state;

	if (isTruthMatch(text, item)) {
		return { ...state, matchedTruth: { ...state.matchedTruth, [id]: true } };
	}

	if (state.config.familyFilter) text = censorText(text);
	const matchedTruth = { ...state.matchedTruth };
	delete matchedTruth[id];

	return maybeFinishEarly({ ...state, lies: { ...state.lies, [id]: text }, matchedTruth }, ctx);
}

function submitVote(
	state: FakeItState,
	optionId: string,
	actor: Actor,
	ctx: GameContext
): FakeItState {
	if (state.phase !== 'vote' || ctx.now >= state.phaseEndsAt) return state;
	const option = state.options.find((o) => o.id === optionId);
	if (!option) return state;

	if (actor.kind === 'audience') {
		if (actor.audienceId in state.audienceVotes) return state;
		return {
			...state,
			audienceVotes: { ...state.audienceVotes, [actor.audienceId]: optionId }
		};
	}

	if (actor.kind !== 'player') return state;
	const id = actor.playerId;
	if (!state.players.some((p) => p.id === id) || id in state.votes) return state;
	if (option.authors.includes(id)) return state;

	return maybeFinishEarly({ ...state, votes: { ...state.votes, [id]: optionId } }, ctx);
}

function maybeFinishEarly(state: FakeItState, ctx: GameContext): FakeItState {
	const present = state.players.filter((p) => state.active.includes(p.id));
	if (state.phase === 'write') {
		if (present.length === 0 || present.every((p) => p.id in state.lies)) {
			return startVote(state, ctx);
		}
	}
	if (state.phase === 'vote') {
		if (present.length === 0 || present.every((p) => p.id in state.votes)) {
			return showResult(state, ctx);
		}
	}
	return state;
}

function phaseDuration(state: FakeItState): number {
	switch (state.phase) {
		case 'intro':
			return INTRO_MS;
		case 'write':
			return state.config.writeSeconds * 1000;
		case 'vote':
			return state.config.voteSeconds * 1000;
		case 'result':
			return RESULT_MS;
		case 'final':
			return 0;
	}
}
