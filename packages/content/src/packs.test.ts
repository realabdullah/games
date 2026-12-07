import { describe, expect, test } from 'bun:test';
import { FLAVOUR, flavourItems, summarize, triviaPackSummaries } from './index.ts';
import {
	emojiPacks,
	fakeItPacks,
	icebreakerPacks,
	impostorPacks,
	sameBrainPacks,
	triviaPacks,
	witPacks
} from './packs/index.ts';

test('the lobby’s trivia summaries match the packs', () => {
	expect(triviaPackSummaries).toEqual(triviaPacks.map(summarize));
});

describe('flavours', () => {
	const packs = { naija: { items: ['a'] }, global: { items: ['b'] } };

	test('Naija by default, global or both on request', () => {
		expect(flavourItems(packs, undefined)).toEqual(['a']);
		expect(flavourItems(packs, FLAVOUR.naija)).toEqual(['a']);
		expect(flavourItems(packs, FLAVOUR.global)).toEqual(['b']);
		expect(flavourItems(packs, FLAVOUR.mix)).toEqual(['a', 'b']);
	});

	test('every flavour has enough for a long game', () => {
		const packs = [
			emojiPacks,
			icebreakerPacks,
			witPacks,
			impostorPacks,
			sameBrainPacks,
			fakeItPacks
		].flatMap(Object.values);
		for (const pack of packs) expect(pack.items.length).toBeGreaterThanOrEqual(40);
	});

	test('Mix never repeats an item: no overlap between flavours', () => {
		for (const packs of [icebreakerPacks, witPacks, sameBrainPacks]) {
			const naija = new Set(packs.naija.items);
			expect(packs.global.items.filter((i) => naija.has(i))).toEqual([]);
		}
	});
});

describe('emoji riddles', () => {
	const all = [...emojiPacks.naija.items, ...emojiPacks.global.items];

	test('clues are emoji only, so they never spell the answer', () => {
		for (const item of all) expect(item.emoji).not.toMatch(/[a-z]/i);
	});

	test('no flags: some phones show them as letters, which gives answers away', () => {
		for (const item of all) expect(item.emoji).not.toMatch(/\p{Regional_Indicator}/u);
	});

	test('no answer appears twice, even across flavours', () => {
		const answers = all.map((item) => item.answer.toLowerCase());
		expect(new Set(answers).size).toBe(answers.length);
	});
});

test('no icebreaker appears twice, even across flavours', () => {
	const prompts = [...icebreakerPacks.naija.items, ...icebreakerPacks.global.items];
	expect(new Set(prompts).size).toBe(prompts.length);
});

test('samebrain prompts never appear twice, even across flavours', () => {
	const prompts = [...sameBrainPacks.naija.items, ...sameBrainPacks.global.items];
	expect(new Set(prompts).size).toBe(prompts.length);
});

describe('impostor pairs', () => {
	const all = [...impostorPacks.naija.items, ...impostorPacks.global.items];

	test('word and decoy are always distinct and non-empty', () => {
		for (const item of all) {
			expect(item.word.trim().length).toBeGreaterThan(0);
			expect(item.decoy.trim().length).toBeGreaterThan(0);
			expect(item.word.toLowerCase()).not.toBe(item.decoy.toLowerCase());
		}
	});

	test('no word appears twice, even across flavours', () => {
		const words = all.map((i) => i.word.toLowerCase());
		expect(new Set(words).size).toBe(words.length);
	});
});

describe('fakeit prompts', () => {
	const all = [...fakeItPacks.naija.items, ...fakeItPacks.global.items];

	test('every prompt has a blank and a non-empty answer', () => {
		for (const item of all) {
			expect(item.prompt).toContain('_____');
			expect(item.answer.trim().length).toBeGreaterThan(0);
		}
	});

	test('no prompt appears twice, even across flavours', () => {
		const prompts = all.map((i) => i.prompt.toLowerCase());
		expect(new Set(prompts).size).toBe(prompts.length);
	});
});
