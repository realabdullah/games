import { describe, expect, test } from 'bun:test';
import type { ImpostorPack } from '@games/content';
import {
	startGame,
	stepFromClient,
	stepSystem,
	viewFor,
	type Actor,
	type GameSession
} from '@games/engine';
import {
	CATCH_BONUS,
	CORRECT_VOTE_POINTS,
	DECEIVED_VOTER_BONUS,
	IMPOSTOR_ESCAPE_POINTS,
	INTRO_MS,
	RESULT_MS,
	impostor,
	type ImpostorState,
	type ImpostorView
} from './index.ts';

const pack: ImpostorPack = {
	id: 'test',
	title: 'Test',
	items: [
		{ word: 'Jollof Rice', decoy: 'Fried Rice', category: 'Food' },
		{ word: 'Guitar', decoy: 'Violin', category: 'Music' },
		{ word: 'Coffee', decoy: 'Tea', category: 'Drinks' }
	]
};

const players = ['ada', 'bob', 'cy', 'dee'].map((id) => ({ id, name: id, avatar: 'rings' }));
const ids = players.map((p) => p.id);
const p = (id: string) => ({ kind: 'player', playerId: id, vip: false }) as const;

function setup(config: Partial<ImpostorState['config']> = {}): GameSession {
	return startGame(impostor, {
		mode: 'party',
		players,
		content: pack,
		config: { rounds: 2, clueSeconds: 30, voteSeconds: 20, familyFilter: true, ...config },
		seed: 7,
		now: 0
	});
}

const state = (s: GameSession) => s.state as ImpostorState;
const send = (
	s: GameSession,
	actor: Exclude<Actor, { kind: 'system' }>,
	action: unknown,
	now = INTRO_MS
) => stepFromClient(impostor, s, action, actor, { now, active: ids });
const tick = (s: GameSession, now: number) => stepSystem(impostor, s, { type: 'tick' }, { now, active: ids });
const view = (s: GameSession, v: Parameters<typeof viewFor>[2]) => viewFor(impostor, s, v) as ImpostorView;

describe('Impostor', () => {
	test('keeps secret words isolated: crew gets word, impostor gets decoy, host sees only category', () => {
		const s = setup();
		tick(s, INTRO_MS);
		const st = state(s);
		expect(st.phase).toBe('clue');
		expect(st.impostorId).toBeTruthy();

		const hostView = view(s, { kind: 'host' });
		expect(hostView.category).toBe(st.pair!.category);
		expect(hostView.you).toBeNull();
		expect(JSON.stringify(hostView)).not.toContain(st.pair!.word);
		expect(JSON.stringify(hostView)).not.toContain(st.pair!.decoy);

		const impView = view(s, { kind: 'player', playerId: st.impostorId! });
		expect(impView.you?.secretWord).toBe(st.pair!.decoy);

		const crewId = ids.find((id) => id !== st.impostorId)!;
		const crewView = view(s, { kind: 'player', playerId: crewId });
		expect(crewView.you?.secretWord).toBe(st.pair!.word);
	});

	test('rejects clues matching the secret word and censors profanity', () => {
		const s = setup();
		tick(s, INTRO_MS);
		const st = state(s);
		const impId = st.impostorId!;
		const crewId = ids.find((id) => id !== impId)!;

		// Crew cannot submit the secret word itself
		send(s, p(crewId), { type: 'clue', text: st.pair!.word });
		expect(state(s).clues[crewId]).toBeUndefined();
		expect(view(s, { kind: 'player', playerId: crewId }).you?.clueRejected).toBe(true);

		// Valid clue clears rejection and censors profanity
		send(s, p(crewId), { type: 'clue', text: 'shit tasty' });
		expect(state(s).clues[crewId]).not.toContain('shit');
		expect(view(s, { kind: 'player', playerId: crewId }).you?.clueRejected).toBe(false);
	});

	test('blocks self-votes, handles audience votes separately, and scores caught impostor', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);
		for (const id of ids) send(s, p(id), { type: 'clue', text: `clue-${id}` });
		expect(state(s).phase).toBe('vote');

		const impId = state(s).impostorId!;
		// Cannot vote for self
		expect(send(s, p(impId), { type: 'vote', targetId: impId })).toBe(false);

		// Audience vote doesn't affect scoring or finish early
		send(s, { kind: 'audience', audienceId: 'aud1' }, { type: 'vote', targetId: impId });

		// All crew vote for impostor, impostor votes for first crew member
		const scapegoat = ids.find((id) => id !== impId)!;
		for (const id of ids) {
			send(s, p(id), { type: 'vote', targetId: id === impId ? scapegoat : impId });
		}

		expect(state(s).phase).toBe('result');
		const res = view(s, { kind: 'host' }).result!;
		expect(res.caught).toBe(true);
		expect(res.impostor.id).toBe(impId);

		for (const id of ids) {
			if (id === impId) expect(state(s).scores[id]).toBe(0);
			else expect(state(s).scores[id]).toBe(CORRECT_VOTE_POINTS + CATCH_BONUS);
		}
	});

	test('rewards impostor escape + deceived voters when impostor avoids majority', () => {
		const s = setup({ rounds: 1 });
		tick(s, INTRO_MS);
		for (const id of ids) send(s, p(id), { type: 'clue', text: `clue-${id}` });

		const impId = state(s).impostorId!;
		const others = ids.filter((id) => id !== impId);
		// One crew votes impostor, two crew vote for others[0], impostor votes others[0]
		send(s, p(others[0]!), { type: 'vote', targetId: impId });
		send(s, p(others[1]!), { type: 'vote', targetId: others[0]! });
		send(s, p(others[2]!), { type: 'vote', targetId: others[0]! });
		send(s, p(impId), { type: 'vote', targetId: others[0]! });

		expect(state(s).phase).toBe('result');
		expect(view(s, { kind: 'host' }).result!.caught).toBe(false);
		expect(state(s).scores[impId]).toBe(IMPOSTOR_ESCAPE_POINTS + 2 * DECEIVED_VOTER_BONUS);
		expect(state(s).scores[others[0]!]).toBe(CORRECT_VOTE_POINTS);
	});

	test('plays multiple rounds without repeating the same impostor back-to-back and finishes', () => {
		const s = setup({ rounds: 2 });
		tick(s, INTRO_MS);
		const firstImp = state(s).impostorId!;

		for (const id of ids) send(s, p(id), { type: 'clue', text: `c1-${id}` });
		const target1 = ids.find((id) => id !== firstImp)!;
		for (const id of ids) {
			send(s, p(id), { type: 'vote', targetId: id === firstImp ? target1 : firstImp });
		}
		expect(state(s).phase).toBe('result');

		tick(s, INTRO_MS + RESULT_MS);
		expect(state(s).phase).toBe('clue');
		expect(state(s).round).toBe(1);
		expect(state(s).impostorId).not.toBe(firstImp);

		const secondImp = state(s).impostorId!;
		for (const id of ids) send(s, p(id), { type: 'clue', text: `c2-${id}` });
		const target2 = ids.find((id) => id !== secondImp)!;
		for (const id of ids) {
			send(s, p(id), { type: 'vote', targetId: id === secondImp ? target2 : secondImp });
		}
		tick(s, INTRO_MS + RESULT_MS * 2);
		expect(state(s).phase).toBe('final');
		expect(impostor.isOver(state(s))).toBe(true);
	});
});
