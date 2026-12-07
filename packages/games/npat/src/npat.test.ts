import { describe, expect, test } from 'bun:test';
import {
	startGame,
	stepFromClient,
	stepSystem,
	viewFor,
	type Actor,
	type GameSession
} from '@games/engine';
import {
	CATEGORIES,
	INTRO_MS,
	RESULT_MS,
	SHARED_POINTS,
	UNIQUE_POINTS,
	matchesLetter,
	npat,
	type NpatState,
	type NpatView
} from './index.ts';

const players = ['ada', 'bob', 'cy'].map((id) => ({ id, name: id, avatar: 'bands' }));
const ids = players.map((p) => p.id);
const p = (id: string) => ({ kind: 'player', playerId: id, vip: false }) as const;

function setup(config: Partial<NpatState['config']> = {}): GameSession {
	return startGame(npat, {
		mode: 'party',
		players,
		content: null,
		config: { rounds: 2, writeSeconds: 45, reviewSeconds: 25, familyFilter: true, ...config },
		seed: 4,
		now: 0
	});
}

const state = (s: GameSession) => s.state as NpatState;
const send = (
	s: GameSession,
	actor: Exclude<Actor, { kind: 'system' }>,
	action: unknown,
	now = INTRO_MS
) => stepFromClient(npat, s, action, actor, { now, active: ids });
const tick = (s: GameSession, now: number) => stepSystem(npat, s, { type: 'tick' }, { now, active: ids });
const view = (s: GameSession, v: Parameters<typeof viewFor>[2]) => viewFor(npat, s, v) as NpatView;

describe('Name, Place, Animal, Thing', () => {
	test('validates starting letters leniently (ignoring accents/case)', () => {
		expect(matchesLetter('Àdà', 'A')).toBe(true);
		expect(matchesLetter('ant', 'A')).toBe(true);
		expect(matchesLetter('Zebra', 'A')).toBe(false);
		expect(matchesLetter('   ', 'A')).toBe(false);
	});

	test('scores unique answers 100, duplicates 50, wrong letter 0', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);
		const L = state(s).letters[0]!;

		send(s, p('ada'), {
			type: 'submit',
			answers: [`${L}da`, `${L}buja`, `${L}nt`, 'WrongFood', `${L}x`]
		});
		send(s, p('bob'), {
			type: 'submit',
			answers: [`${L}da`, `${L}ccra`, '', '', '']
		});
		send(s, p('cy'), {
			type: 'submit',
			answers: ['', '', '', '', '']
		});

		expect(state(s).phase).toBe('review');
		for (const id of ids) send(s, p(id), { type: 'ready' });
		expect(state(s).phase).toBe('result');

		// Ada: Name shared (50), Place unique (100), Animal unique (100), Food wrong (0), Thing unique (100) = 350
		expect(state(s).scores.ada).toBe(SHARED_POINTS + UNIQUE_POINTS * 3);
		// Bob: Name shared (50), Place unique (100) = 150
		expect(state(s).scores.bob).toBe(SHARED_POINTS + UNIQUE_POINTS);
		expect(state(s).scores.cy).toBe(0);
	});

	test('majority flags reject an entry during review and disallow self-flagging', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);
		const L = state(s).letters[0]!;

		send(s, p('ada'), { type: 'submit', answers: [`${L}xyz`, '', '', '', ''] });
		send(s, p('bob'), { type: 'submit', answers: [`${L}bob`, '', '', '', ''] });
		send(s, p('cy'), { type: 'submit', answers: ['', '', '', '', ''] });

		expect(state(s).phase).toBe('review');
		// Cannot flag own answer
		expect(send(s, p('ada'), { type: 'flag', targetId: 'ada', category: 0 })).toBe(false);

		// 1 of 2 other players is NOT > 2/2 = 1
		send(s, p('bob'), { type: 'flag', targetId: 'ada', category: 0 });
		expect(view(s, { kind: 'host' }).review[0]!.entries[0]!.rejected).toBe(false);

		// 2 of 2 other players IS > 1 => rejected
		send(s, p('cy'), { type: 'flag', targetId: 'ada', category: 0 });
		expect(view(s, { kind: 'host' }).review[0]!.entries[0]!.rejected).toBe(true);

		for (const id of ids) send(s, p(id), { type: 'ready' });
		expect(state(s).scores.ada).toBe(0);
		expect(state(s).scores.bob).toBe(UNIQUE_POINTS);
	});

	test('skips review when nobody wrote a valid answer and advances through all rounds', () => {
		const s = setup({ rounds: 2 });
		tick(s, INTRO_MS);
		const blank = CATEGORIES.map(() => '');
		for (const id of ids) send(s, p(id), { type: 'submit', answers: blank });
		expect(state(s).phase).toBe('result');

		tick(s, INTRO_MS + RESULT_MS);
		expect(state(s).phase).toBe('write');
		expect(state(s).round).toBe(1);

		for (const id of ids) send(s, p(id), { type: 'submit', answers: blank });
		tick(s, INTRO_MS + RESULT_MS * 2);
		expect(state(s).phase).toBe('final');
		expect(npat.isOver(state(s))).toBe(true);
	});

	test('censors profanity when familyFilter is on', () => {
		const s = setup({ rounds: 1, familyFilter: true });
		tick(s, INTRO_MS);
		const L = state(s).letters[0]!;
		send(s, p('ada'), { type: 'submit', answers: [`${L} shit`, '', '', '', ''] });
		expect(state(s).answers.ada![0]).not.toContain('shit');
	});
});
