import { censorText, type PromptPack } from '@games/content';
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
 * Same Brain. Everyone answers the same prompt at once. You score for every
 * other player whose answer matches yours; the biggest group gets a Hive Mind bonus.
 */

export const INTRO_MS = 4_000;
export const RESULT_MS = 7_000;
export const MAX_ANSWER_LENGTH = 40;
export const MATCH_POINTS = 100;
export const HIVE_MIND_BONUS = 100;

export interface SameBrainConfig {
	rounds: number;
	writeSeconds: number;
	familyFilter: boolean;
}

type Phase = 'intro' | 'write' | 'result' | 'final';

export interface SameBrainGroup {
	text: string;
	players: GamePlayer[];
	pointsEach: number;
	isHiveMind: boolean;
}

export interface SameBrainState {
	phase: Phase;
	players: GamePlayer[];
	prompts: string[];
	round: number;
	config: SameBrainConfig;
	phaseEndsAt: number;
	answers: Record<string, string>;
	scores: Record<string, number>;
	lastPoints: Record<string, number>;
	groups: SameBrainGroup[];
	active: string[];
}

export type SameBrainAction = { type: 'answer'; text: string } | { type: 'next' };

export interface SameBrainView {
	phase: Phase;
	round: number;
	rounds: number;
	prompt: string | null;
	endsAt: number;
	durationMs: number;
	doneCount: number;
	expectedCount: number;
	you: {
		answered: boolean;
		myAnswer: string | null;
		points: number;
		score: number;
		rank: number | null;
	} | null;
	groups: SameBrainGroup[];
	leaderboard: LeaderboardEntry[];
}

export const sameBrain = defineGame<
	SameBrainState,
	SameBrainAction,
	SameBrainConfig,
	PromptPack,
	SameBrainView
>({
	meta: {
		id: 'samebrain',
		name: 'Same Brain',
		tagline: 'Think like the room. Match the crowd to score.',
		tags: ['bonding', 'fun'],
		modes: ['party', 'online'],
		players: { min: 3, max: 12 },
		audience: false,
		durationMin: 8
	},

	defaultConfig: { rounds: 6, writeSeconds: 25, familyFilter: true },

	setup({ config, players, content }, ctx) {
		return {
			phase: 'intro',
			players,
			prompts: ctx.rng.shuffle(content.items).slice(0, config.rounds),
			round: 0,
			config,
			phaseEndsAt: ctx.now + INTRO_MS,
			answers: {},
			scores: Object.fromEntries(players.map((p) => [p.id, 0])),
			lastPoints: {},
			groups: [],
			active: players.map((p) => p.id)
		};
	},

	parseAction(raw) {
		if (typeof raw !== 'object' || raw === null) return null;
		const a = raw as Record<string, unknown>;
		if (a.type === 'next') return { type: 'next' };
		if (a.type === 'answer' && typeof a.text === 'string') return { type: 'answer', text: a.text };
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
			case 'answer':
				return submitAnswer(state, action.text, actor, ctx);
		}
	},

	view(state, viewer) {
		const ranked = rankPlayers(state.players, state.scores, state.lastPoints);
		const playing = viewer.kind === 'player' && state.players.some((p) => p.id === viewer.playerId);

		let you: SameBrainView['you'] = null;
		if (playing) {
			const id = viewer.playerId;
			you = {
				answered: id in state.answers,
				myAnswer: state.answers[id] ?? null,
				points: state.phase === 'result' ? (state.lastPoints[id] ?? 0) : 0,
				score: state.scores[id] ?? 0,
				rank: ranked.find((e) => e.id === id)?.rank ?? null
			};
		}

		const present = new Set(state.active);
		return {
			phase: state.phase,
			round: state.round,
			rounds: state.prompts.length || state.config.rounds,
			prompt: state.phase === 'write' || state.phase === 'result' ? (state.prompts[state.round] ?? null) : null,
			endsAt: state.phaseEndsAt,
			durationMs: phaseDuration(state),
			doneCount: Object.keys(state.answers).filter((id) => present.has(id)).length,
			expectedCount: state.players.filter((p) => present.has(p.id)).length,
			you,
			groups: state.phase === 'result' ? state.groups : [],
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

/** Strip leading articles and simple trailing plural 's' so "A dog" matches "dogs". */
export function answerKey(raw: string): string {
	const trimmed = raw.trim().replace(/^(?:a|an|the)\s+/i, '');
	const norm = normalize(trimmed || raw);
	if (norm.length > 3 && norm.endsWith('s') && !norm.endsWith('ss')) {
		return norm.slice(0, -1);
	}
	return norm;
}

// ---------- transitions ----------

function advance(state: SameBrainState, ctx: GameContext): SameBrainState {
	switch (state.phase) {
		case 'intro':
			return startRound(state, 0, ctx);
		case 'write':
			return showResult(state, ctx);
		case 'result':
			return state.round + 1 < state.prompts.length
				? startRound(state, state.round + 1, ctx)
				: finish(state, ctx);
		case 'final':
			return state;
	}
}

function startRound(state: SameBrainState, round: number, ctx: GameContext): SameBrainState {
	if (!state.prompts[round]) return finish(state, ctx);
	return {
		...state,
		phase: 'write',
		round,
		answers: {},
		lastPoints: {},
		groups: [],
		phaseEndsAt: ctx.now + state.config.writeSeconds * 1000
	};
}

function showResult(state: SameBrainState, ctx: GameContext): SameBrainState {
	const buckets = new Map<string, { texts: string[]; players: GamePlayer[] }>();
	for (const player of state.players) {
		const text = state.answers[player.id];
		if (!text) continue;
		const key = answerKey(text);
		if (!key) continue;
		const bucket = buckets.get(key) ?? { texts: [], players: [] };
		bucket.texts.push(text);
		bucket.players.push(player);
		buckets.set(key, bucket);
	}

	const rawGroups = [...buckets.values()].sort((a, b) => b.players.length - a.players.length);
	const topSize = rawGroups[0]?.players.length ?? 0;
	const hasUniqueHiveMind =
		topSize >= 2 && (rawGroups.length === 1 || rawGroups[1]!.players.length < topSize);

	const points: Record<string, number> = {};
	const groups: SameBrainGroup[] = rawGroups.map((bucket, index) => {
		const k = bucket.players.length;
		const isHiveMind = index === 0 && hasUniqueHiveMind;
		const pointsEach = k >= 2 ? (k - 1) * MATCH_POINTS + (isHiveMind ? HIVE_MIND_BONUS : 0) : 0;
		for (const p of bucket.players) points[p.id] = pointsEach;
		return {
			text: mostFrequentText(bucket.texts),
			players: bucket.players,
			pointsEach,
			isHiveMind
		};
	});

	return {
		...state,
		phase: 'result',
		groups,
		scores: addPoints(state.scores, points),
		lastPoints: points,
		phaseEndsAt: ctx.now + RESULT_MS
	};
}

function mostFrequentText(texts: string[]): string {
	const counts = new Map<string, number>();
	let best = texts[0]!;
	let bestCount = 0;
	for (const t of texts) {
		const n = (counts.get(t) ?? 0) + 1;
		counts.set(t, n);
		if (n > bestCount) {
			best = t;
			bestCount = n;
		}
	}
	return best;
}

function finish(state: SameBrainState, ctx: GameContext): SameBrainState {
	return { ...state, phase: 'final', phaseEndsAt: ctx.now };
}

function submitAnswer(
	state: SameBrainState,
	raw: string,
	actor: Actor,
	ctx: GameContext
): SameBrainState {
	if (state.phase !== 'write' || ctx.now >= state.phaseEndsAt || actor.kind !== 'player')
		return state;
	const id = actor.playerId;
	if (!state.players.some((p) => p.id === id) || id in state.answers) return state;

	let text = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_ANSWER_LENGTH);
	if (!text || !answerKey(text)) return state;
	if (state.config.familyFilter) text = censorText(text);

	return maybeFinishEarly({ ...state, answers: { ...state.answers, [id]: text } }, ctx);
}

function maybeFinishEarly(state: SameBrainState, ctx: GameContext): SameBrainState {
	if (state.phase !== 'write') return state;
	const present = state.players.filter((p) => state.active.includes(p.id));
	if (present.length === 0 || present.every((p) => p.id in state.answers)) {
		return showResult(state, ctx);
	}
	return state;
}

function phaseDuration(state: SameBrainState): number {
	switch (state.phase) {
		case 'intro':
			return INTRO_MS;
		case 'write':
			return state.config.writeSeconds * 1000;
		case 'result':
			return RESULT_MS;
		case 'final':
			return 0;
	}
}
