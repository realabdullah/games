import { censorText, type ImpostorPack, type ImpostorPair } from '@games/content';
import {
	addPoints,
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
 * Impostor. Everyone gets the same secret word except one impostor who gets a
 * close decoy. Players give a short clue, then vote on who doesn't belong.
 */

export const INTRO_MS = 4_000;
export const RESULT_MS = 8_000;
export const MAX_CLUE_LENGTH = 40;
export const CORRECT_VOTE_POINTS = 200;
export const CATCH_BONUS = 100;
export const IMPOSTOR_ESCAPE_POINTS = 300;
export const DECEIVED_VOTER_BONUS = 50;

export interface ImpostorConfig {
	rounds: number;
	clueSeconds: number;
	voteSeconds: number;
	familyFilter: boolean;
}

type Phase = 'intro' | 'clue' | 'vote' | 'result' | 'final';

export interface ImpostorState {
	phase: Phase;
	players: GamePlayer[];
	deck: ImpostorPair[];
	round: number;
	config: ImpostorConfig;
	phaseEndsAt: number;
	pair: ImpostorPair | null;
	impostorId: string | null;
	lastImpostorId: string | null;
	clues: Record<string, string>;
	clueRejected: Record<string, boolean>;
	votes: Record<string, string>;
	audienceVotes: Record<string, string>;
	scores: Record<string, number>;
	lastPoints: Record<string, number>;
	active: string[];
}

export type ImpostorAction =
	| { type: 'clue'; text: string }
	| { type: 'vote'; targetId: string }
	| { type: 'next' };

export interface ImpostorView {
	phase: Phase;
	round: number;
	rounds: number;
	endsAt: number;
	durationMs: number;
	category: string | null;
	doneCount: number;
	expectedCount: number;
	players: GamePlayer[];
	clues: { player: GamePlayer; clue: string | null }[];
	you: {
		/** Crew sees word; impostor sees decoy. Never told which one. */
		secretWord: string | null;
		clue: string | null;
		clueRejected: boolean;
		vote: string | null;
		points: number;
		score: number;
		rank: number | null;
	} | null;
	result: {
		impostor: GamePlayer;
		word: string;
		decoy: string;
		caught: boolean;
		tally: { player: GamePlayer; votes: number; isImpostor: boolean }[];
	} | null;
	leaderboard: LeaderboardEntry[];
}

export const impostor = defineGame<
	ImpostorState,
	ImpostorAction,
	ImpostorConfig,
	ImpostorPack,
	ImpostorView
>({
	meta: {
		id: 'impostor',
		name: 'Impostor',
		tagline: 'One player got a different word. Give a clue, then spot them.',
		tags: ['bonding', 'fun'],
		modes: ['party', 'online'],
		players: { min: 3, max: 12 },
		audience: true,
		durationMin: 10
	},

	defaultConfig: { rounds: 3, clueSeconds: 35, voteSeconds: 30, familyFilter: true },

	setup({ config, players, content }, ctx) {
		return {
			phase: 'intro',
			players,
			deck: ctx.rng.shuffle(content.items),
			round: 0,
			config,
			phaseEndsAt: ctx.now + INTRO_MS,
			pair: null,
			impostorId: null,
			lastImpostorId: null,
			clues: {},
			clueRejected: {},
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
		if (a.type === 'clue' && typeof a.text === 'string') return { type: 'clue', text: a.text };
		if (a.type === 'vote' && typeof a.targetId === 'string') {
			return { type: 'vote', targetId: a.targetId };
		}
		return null;
	},

	reduce(state, action, actor, ctx) {
		switch (action.type) {
			case 'tick':
				return ctx.now >= state.phaseEndsAt ? advance(state, ctx) : state;
			case 'join':
				return state;
			case 'roster':
				return maybeFinishEarly({ ...state, active: [...ctx.active] }, ctx);
			case 'next':
				return isController(actor) && state.phase !== 'final' ? advance(state, ctx) : state;
			case 'clue':
				return submitClue(state, action.text, actor, ctx);
			case 'vote':
				return submitVote(state, action.targetId, actor, ctx);
		}
	},

	view(state, viewer) {
		const ranked = rankPlayers(state.players, state.scores, state.lastPoints);
		const playing = viewer.kind === 'player' && state.players.some((p) => p.id === viewer.playerId);
		const showClues = state.phase === 'vote' || state.phase === 'result';

		let you: ImpostorView['you'] = null;
		if (playing) {
			const id = viewer.playerId;
			const secretWord =
				state.pair && (state.phase === 'clue' || state.phase === 'vote')
					? id === state.impostorId
						? state.pair.decoy
						: state.pair.word
					: null;
			you = {
				secretWord,
				clue: state.clues[id] ?? null,
				clueRejected: !!state.clueRejected[id],
				vote: state.votes[id] ?? null,
				points: state.phase === 'result' ? (state.lastPoints[id] ?? 0) : 0,
				score: state.scores[id] ?? 0,
				rank: ranked.find((e) => e.id === id)?.rank ?? null
			};
		} else if (viewer.kind === 'audience') {
			you = {
				secretWord: null,
				clue: null,
				clueRejected: false,
				vote: state.audienceVotes[viewer.audienceId] ?? null,
				points: 0,
				score: 0,
				rank: null
			};
		}

		let result: ImpostorView['result'] = null;
		if (state.phase === 'result' && state.pair && state.impostorId) {
			const impostorPlayer = state.players.find((p) => p.id === state.impostorId)!;
			const counts = countVotes(state);
			result = {
				impostor: impostorPlayer,
				word: state.pair.word,
				decoy: state.pair.decoy,
				caught: isImpostorCaught(state, counts),
				tally: state.players
					.map((player) => ({
						player,
						votes: counts[player.id] ?? 0,
						isImpostor: player.id === state.impostorId
					}))
					.sort((a, b) => b.votes - a.votes)
			};
		}

		const present = new Set(state.active);
		const expectedCount = state.players.filter((p) => present.has(p.id)).length;
		const doneCount =
			state.phase === 'clue'
				? Object.keys(state.clues).filter((id) => present.has(id)).length
				: Object.keys(state.votes).filter((id) => present.has(id)).length;

		return {
			phase: state.phase,
			round: state.round,
			rounds: state.config.rounds,
			endsAt: state.phaseEndsAt,
			durationMs: phaseDuration(state),
			category: state.pair?.category ?? null,
			doneCount,
			expectedCount,
			players: state.players,
			clues: showClues
				? state.players.map((player) => ({ player, clue: state.clues[player.id] ?? null }))
				: [],
			you,
			result,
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

// ---------- transitions ----------

function advance(state: ImpostorState, ctx: GameContext): ImpostorState {
	switch (state.phase) {
		case 'intro':
			return startRound(state, 0, ctx);
		case 'clue':
			return startVote(state, ctx);
		case 'vote':
			return showResult(state, ctx);
		case 'result':
			return state.round + 1 < state.config.rounds
				? startRound(state, state.round + 1, ctx)
				: finish(state, ctx);
		case 'final':
			return state;
	}
}

function startRound(state: ImpostorState, round: number, ctx: GameContext): ImpostorState {
	const pair = state.deck[round];
	const candidates = state.players.filter((p) => state.active.includes(p.id));
	if (!pair || candidates.length < 2) return finish(state, ctx);

	const pool =
		candidates.length >= 2 && state.lastImpostorId
			? candidates.filter((p) => p.id !== state.lastImpostorId)
			: candidates;
	const impostorPlayer = ctx.rng.pick(pool.length > 0 ? pool : candidates);

	return {
		...state,
		phase: 'clue',
		round,
		pair,
		impostorId: impostorPlayer.id,
		lastImpostorId: impostorPlayer.id,
		clues: {},
		clueRejected: {},
		votes: {},
		audienceVotes: {},
		lastPoints: {},
		phaseEndsAt: ctx.now + state.config.clueSeconds * 1000
	};
}

function startVote(state: ImpostorState, ctx: GameContext): ImpostorState {
	return {
		...state,
		phase: 'vote',
		votes: {},
		audienceVotes: {},
		phaseEndsAt: ctx.now + state.config.voteSeconds * 1000
	};
}

function showResult(state: ImpostorState, ctx: GameContext): ImpostorState {
	const points = Object.fromEntries(state.players.map((p) => [p.id, 0]));
	const impostorId = state.impostorId;
	if (impostorId) {
		const counts = countVotes(state);
		const caught = isImpostorCaught(state, counts);
		for (const [voterId, targetId] of Object.entries(state.votes)) {
			if (voterId === impostorId) continue;
			if (targetId === impostorId) {
				points[voterId] = (points[voterId] ?? 0) + CORRECT_VOTE_POINTS + (caught ? CATCH_BONUS : 0);
			} else if (!caught) {
				points[impostorId] = (points[impostorId] ?? 0) + DECEIVED_VOTER_BONUS;
			}
		}
		if (!caught) {
			points[impostorId] = (points[impostorId] ?? 0) + IMPOSTOR_ESCAPE_POINTS;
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

function finish(state: ImpostorState, ctx: GameContext): ImpostorState {
	return { ...state, phase: 'final', phaseEndsAt: ctx.now };
}

function submitClue(
	state: ImpostorState,
	raw: string,
	actor: Actor,
	ctx: GameContext
): ImpostorState {
	if (state.phase !== 'clue' || ctx.now >= state.phaseEndsAt || actor.kind !== 'player')
		return state;
	const id = actor.playerId;
	if (!state.players.some((p) => p.id === id) || id in state.clues || !state.pair) return state;

	let text = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_CLUE_LENGTH);
	if (!text) return state;

	const yourWord = id === state.impostorId ? state.pair.decoy : state.pair.word;
	if (normalize(text) === normalize(yourWord)) {
		return { ...state, clueRejected: { ...state.clueRejected, [id]: true } };
	}

	if (state.config.familyFilter) text = censorText(text);
	const clueRejected = { ...state.clueRejected };
	delete clueRejected[id];

	return maybeFinishEarly(
		{ ...state, clues: { ...state.clues, [id]: text }, clueRejected },
		ctx
	);
}

function submitVote(
	state: ImpostorState,
	targetId: string,
	actor: Actor,
	ctx: GameContext
): ImpostorState {
	if (state.phase !== 'vote' || ctx.now >= state.phaseEndsAt) return state;
	if (!state.players.some((p) => p.id === targetId)) return state;

	if (actor.kind === 'audience') {
		if (actor.audienceId in state.audienceVotes) return state;
		return {
			...state,
			audienceVotes: { ...state.audienceVotes, [actor.audienceId]: targetId }
		};
	}

	if (actor.kind !== 'player') return state;
	const id = actor.playerId;
	if (id === targetId || !state.players.some((p) => p.id === id) || id in state.votes) {
		return state;
	}
	return maybeFinishEarly({ ...state, votes: { ...state.votes, [id]: targetId } }, ctx);
}

function maybeFinishEarly(state: ImpostorState, ctx: GameContext): ImpostorState {
	const present = state.players.filter((p) => state.active.includes(p.id));
	if (state.phase === 'clue') {
		if (present.length === 0 || present.every((p) => p.id in state.clues)) {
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

function countVotes(state: ImpostorState): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const targetId of Object.values(state.votes)) {
		counts[targetId] = (counts[targetId] ?? 0) + 1;
	}
	return counts;
}

function isImpostorCaught(state: ImpostorState, counts: Record<string, number>): boolean {
	if (!state.impostorId) return false;
	const impostorVotes = counts[state.impostorId] ?? 0;
	if (impostorVotes === 0) return false;
	return Object.entries(counts).every(
		([id, count]) => id === state.impostorId || count < impostorVotes
	);
}

function phaseDuration(state: ImpostorState): number {
	switch (state.phase) {
		case 'intro':
			return INTRO_MS;
		case 'clue':
			return state.config.clueSeconds * 1000;
		case 'vote':
			return state.config.voteSeconds * 1000;
		case 'result':
			return RESULT_MS;
		case 'final':
			return 0;
	}
}
