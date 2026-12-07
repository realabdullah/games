import { describe, expect, test } from 'bun:test';
import type { PromptPack } from '@games/content';
import {
	startGame,
	stepFromClient,
	stepSystem,
	viewFor,
	type Actor,
	type GameSession
} from '@games/engine';
import {
	HIVE_MIND_BONUS,
	INTRO_MS,
	MATCH_POINTS,
	RESULT_MS,
	answerKey,
	sameBrain,
	type SameBrainState,
	type SameBrainView
} from './index.ts';

const pack: PromptPack = {
	id: 'test',
	title: 'Test',
	items: ['Best fruit', 'Best drink', 'Best sport', 'Best snack']
};

const players = ['ada', 'bob', 'cy', 'dee'].map((id) => ({ id, name: id, avatar: 'stripes' }));
const ids = players.map((p) => p.id);
const p = (id: string) => ({ kind: 'player', playerId: id, vip: false }) as const;

function setup(config: Partial<SameBrainState['config']> = {}): GameSession {
	return startGame(sameBrain, {
		mode: 'party',
		players,
		content: pack,
		config: { rounds: 2, writeSeconds: 25, familyFilter: true, ...config },
		seed: 5,
		now: 0
	});
}

const state = (s: GameSession) => s.state as SameBrainState;
const send = (
	s: GameSession,
	actor: Exclude<Actor, { kind: 'system' }>,
	action: unknown,
	now = INTRO_MS
) => stepFromClient(sameBrain, s, action, actor, { now, active: ids });
const tick = (s: GameSession, now: number) =>
	stepSystem(sameBrain, s, { type: 'tick' }, { now, active: ids });
const view = (s: GameSession, v: Parameters<typeof viewFor>[2]) =>
	viewFor(sameBrain, s, v) as SameBrainView;

describe('Same Brain', () => {
	test('normalizes leading articles, punctuation, and simple plurals', () => {
		expect(answerKey('The Apples!')).toBe(answerKey('apple'));
		expect(answerKey('a banana')).toBe(answerKey('Bananas'));
		expect(answerKey('chess')).toBe('chess');
	});

	test('groups matching answers and awards Hive Mind bonus to strictly largest group', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);
		expect(state(s).phase).toBe('write');

		send(s, p('ada'), { type: 'answer', text: 'Mango' });
		send(s, p('bob'), { type: 'answer', text: 'a mangos' });
		send(s, p('cy'), { type: 'answer', text: 'mango' });
		send(s, p('dee'), { type: 'answer', text: 'Pineapple' });

		expect(state(s).phase).toBe('result');
		const groups = view(s, { kind: 'host' }).groups;
		expect(groups).toHaveLength(2);
		expect(groups[0]!.isHiveMind).toBe(true);
		expect(groups[0]!.players).toHaveLength(3);

		const expectedTop = (3 - 1) * MATCH_POINTS + HIVE_MIND_BONUS;
		expect(state(s).scores.ada).toBe(expectedTop);
		expect(state(s).scores.bob).toBe(expectedTop);
		expect(state(s).scores.cy).toBe(expectedTop);
		expect(state(s).scores.dee).toBe(0);
	});

	test('no Hive Mind bonus on a tie for largest group', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);

		send(s, p('ada'), { type: 'answer', text: 'Mango' });
		send(s, p('bob'), { type: 'answer', text: 'Mango' });
		send(s, p('cy'), { type: 'answer', text: 'Banana' });
		send(s, p('dee'), { type: 'answer', text: 'Banana' });

		const groups = view(s, { kind: 'host' }).groups;
		expect(groups.every((g) => !g.isHiveMind)).toBe(true);
		for (const id of ids) expect(state(s).scores[id]).toBe(MATCH_POINTS);
	});

	test('censors profanity and finishes after all rounds', () => {
		const s = setup({ rounds: 2, familyFilter: true });
		tick(s, INTRO_MS);
		send(s, p('ada'), { type: 'answer', text: 'shit good' });
		expect(state(s).answers.ada).not.toContain('shit');

		for (const id of ['bob', 'cy', 'dee']) send(s, p(id), { type: 'answer', text: 'rice' });
		expect(state(s).phase).toBe('result');

		tick(s, INTRO_MS + RESULT_MS);
		expect(state(s).phase).toBe('write');
		expect(state(s).round).toBe(1);

		for (const id of ids) send(s, p(id), { type: 'answer', text: 'tea' });
		tick(s, INTRO_MS + RESULT_MS * 2);
		expect(state(s).phase).toBe('final');
		expect(sameBrain.isOver(state(s))).toBe(true);
	});
});
