import { describe, expect, test } from 'bun:test';
import type { FakeItPack } from '@games/content';
import {
	startGame,
	stepFromClient,
	stepSystem,
	viewFor,
	type Actor,
	type GameSession
} from '@games/engine';
import {
	FOOLED_POINTS,
	INTRO_MS,
	RESULT_MS,
	TRUTH_POINTS,
	fakeIt,
	type FakeItState,
	type FakeItView
} from './index.ts';

const pack: FakeItPack = {
	id: 'test',
	title: 'Test',
	items: [
		{ category: 'Animals', prompt: 'An octopus has _____ blood.', answer: 'blue', also: ['azure'] },
		{ category: 'Space', prompt: 'A day on Venus is longer than a _____.', answer: 'year' }
	]
};

const players = ['ada', 'bob', 'cy'].map((id) => ({ id, name: id, avatar: 'dots' }));
const ids = players.map((p) => p.id);
const p = (id: string) => ({ kind: 'player', playerId: id, vip: false }) as const;

function setup(config: Partial<FakeItState['config']> = {}): GameSession {
	return startGame(fakeIt, {
		mode: 'party',
		players,
		content: pack,
		config: { rounds: 2, writeSeconds: 40, voteSeconds: 25, familyFilter: true, ...config },
		seed: 9,
		now: 0
	});
}

const state = (s: GameSession) => s.state as FakeItState;
const send = (
	s: GameSession,
	actor: Exclude<Actor, { kind: 'system' }>,
	action: unknown,
	now = INTRO_MS
) => stepFromClient(fakeIt, s, action, actor, { now, active: ids });
const tick = (s: GameSession, now: number) =>
	stepSystem(fakeIt, s, { type: 'tick' }, { now, active: ids });
const view = (s: GameSession, v: Parameters<typeof viewFor>[2]) => viewFor(fakeIt, s, v) as FakeItView;

describe('Fake It', () => {
	test('hides real answer during write/vote and rejects lies matching the truth', () => {
		const s = setup();
		tick(s, INTRO_MS);
		const st = state(s);
		const currentItem = st.items[0]!;

		expect(JSON.stringify(view(s, { kind: 'host' }))).not.toContain(currentItem.answer);

		// Submitting the truth (or alias) is rejected with matchedTruth flag
		send(s, p('ada'), { type: 'lie', text: currentItem.answer.toUpperCase() });
		expect(state(s).lies.ada).toBeUndefined();
		expect(view(s, { kind: 'player', playerId: 'ada' }).you?.matchedTruth).toBe(true);

		if (currentItem.also?.[0]) {
			send(s, p('ada'), { type: 'lie', text: currentItem.also[0] });
			expect(state(s).lies.ada).toBeUndefined();
		}

		// Submitting an actual lie clears matchedTruth
		send(s, p('ada'), { type: 'lie', text: 'green' });
		expect(state(s).lies.ada).toBe('green');
		expect(view(s, { kind: 'player', playerId: 'ada' }).you?.matchedTruth).toBe(false);
	});

	test('merges duplicate lies, prevents self-voting, and awards truth + fooling points', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);

		// Ada and Bob submit the same normalized lie; Cy submits a unique lie
		send(s, p('ada'), { type: 'lie', text: 'Violet' });
		send(s, p('bob'), { type: 'lie', text: 'violet!' });
		send(s, p('cy'), { type: 'lie', text: 'clear' });

		expect(state(s).phase).toBe('vote');
		// 1 truth + 2 unique lies = 3 options
		expect(state(s).options).toHaveLength(3);

		// Vote view never leaks isTruth
		const hostVoteView = view(s, { kind: 'host' });
		expect('isTruth' in hostVoteView.options[0]!).toBe(false);

		const adaOptions = view(s, { kind: 'player', playerId: 'ada' }).options;
		const sharedLie = adaOptions.find((o) => o.isYours)!;
		expect(sharedLie.text.toLowerCase()).toBe('violet');

		// Ada and Bob cannot vote for their own merged lie
		expect(send(s, p('ada'), { type: 'vote', optionId: sharedLie.id })).toBe(false);
		expect(send(s, p('bob'), { type: 'vote', optionId: sharedLie.id })).toBe(false);

		const truthOpt = state(s).options.find((o) => o.isTruth)!;
		const cyOpt = state(s).options.find((o) => o.authors.includes('cy'))!;

		// Ada spots truth (+200), Bob falls for Cy's lie (+100 to Cy), Cy falls for Ada+Bob's lie (+100 each)
		send(s, p('ada'), { type: 'vote', optionId: truthOpt.id });
		send(s, p('bob'), { type: 'vote', optionId: cyOpt.id });
		send(s, p('cy'), { type: 'vote', optionId: sharedLie.id });

		expect(state(s).phase).toBe('result');
		expect(state(s).scores.ada).toBe(TRUTH_POINTS + FOOLED_POINTS);
		expect(state(s).scores.bob).toBe(FOOLED_POINTS);
		expect(state(s).scores.cy).toBe(FOOLED_POINTS);
	});

	test('plays through all rounds to final', () => {
		const s = setup({ rounds: 2 });
		tick(s, INTRO_MS);
		for (const id of ids) send(s, p(id), { type: 'lie', text: `lie1-${id}` });
		const truth1 = state(s).options.find((o) => o.isTruth)!;
		for (const id of ids) send(s, p(id), { type: 'vote', optionId: truth1.id });
		tick(s, INTRO_MS + RESULT_MS);
		expect(state(s).phase).toBe('write');
		expect(state(s).round).toBe(1);

		for (const id of ids) send(s, p(id), { type: 'lie', text: `lie2-${id}` });
		const truth2 = state(s).options.find((o) => o.isTruth)!;
		for (const id of ids) send(s, p(id), { type: 'vote', optionId: truth2.id });
		tick(s, INTRO_MS + RESULT_MS * 2);
		expect(state(s).phase).toBe('final');
		expect(fakeIt.isOver(state(s))).toBe(true);
	});
});
