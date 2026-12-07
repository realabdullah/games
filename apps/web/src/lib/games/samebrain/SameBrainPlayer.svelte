<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import SittingOut from '$lib/components/SittingOut.svelte';
	import TextAnswer from '$lib/components/TextAnswer.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { PlayerViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import { MAX_ANSWER_LENGTH, type SameBrainView } from '@games/samebrain';

	let {
		view: raw,
		clockOffset,
		youId,
		audience,
		canControl,
		onaction,
		onplayagain,
		onendgame
	}: PlayerViewProps = $props();
	const view = $derived(raw as SameBrainView);
	const you = $derived(view.you);
	const m = t.samebrain;
	const g = t.games;
	const next = () => onaction({ type: 'next' });
</script>

<section class="play">
	{#if !you && !audience && view.phase !== 'final'}<SittingOut />{/if}
	{#if view.phase === 'intro'}
		<div class="center">
			<h2 class="huge">{g.getReady}</h2>
			<p>{m.howTo}</p>
			<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
			{#if canControl}<button class="btn" onclick={next}>{g.startNow}</button>{/if}
		</div>
	{:else if view.phase === 'write'}
		<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		<h2 class="prompt">{view.prompt}</h2>
		{#if !you}
			<p class="waiting card">{g.done(view.doneCount, view.expectedCount)}</p>
		{:else if you.answered}
			<p class="mine card">“{you.myAnswer}”</p>
			<p class="waiting">{g.lockedIn}</p>
		{:else}
			<TextAnswer
				label={m.yourAnswer}
				maxLength={MAX_ANSWER_LENGTH}
				placeholder={m.placeholder}
				onsubmit={(text) => onaction({ type: 'answer', text })}
			/>
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'result'}
		<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		<h2 class="prompt">{view.prompt}</h2>
		<div class="groups">
			{#each view.groups as group (group.text + group.players.map((p) => p.id).join(','))}
				<div
					class="card group"
					class:hive={group.isHiveMind}
					class:mine={group.players.some((p) => p.id === youId)}
				>
					<div class="group-head">
						<strong>{group.text}</strong>
						<span>{m.matched(group.players.length)}</span>
					</div>
				</div>
			{/each}
		</div>
		{#if you}
			<div class="card score-card">
				{#if you.points > 0}
					<p class="points">{g.points(you.points)}</p>
				{:else}
					<p class="muted">{m.loneWolf}</p>
				{/if}
			</div>
		{/if}
		{#if canControl}<button class="btn primary" onclick={next}>{g.next}</button>{/if}
	{:else if view.phase === 'final'}
		<FinalScores
			leaderboard={view.leaderboard}
			youId={audience ? null : youId}
			{canControl}
			{onplayagain}
			{onendgame}
		/>
	{/if}
</section>

<style>
	.play {
		display: grid;
		gap: 16px;
	}
	.center {
		display: grid;
		gap: 14px;
		justify-items: center;
		padding: 24px 0;
		text-align: center;
	}
	.kicker {
		font-weight: 700;
		color: var(--gold);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		font-size: 0.9rem;
	}
	.huge {
		font-size: clamp(2.4rem, 10vw, 3.5rem);
	}
	.prompt {
		font-size: clamp(1.5rem, 6vw, 2.1rem);
	}
	.mine,
	.waiting {
		padding: 18px;
		font-weight: 750;
		text-align: center;
	}
	.groups {
		display: grid;
		gap: 10px;
	}
	.group {
		padding: 14px 16px;
	}
	.group.hive {
		background: var(--gold);
		--ink: var(--indigo);
		--ink-soft: var(--faded);
		color: var(--ink);
	}
	.group.mine {
		outline: 2.5px dashed var(--starch);
		outline-offset: 3px;
	}
	.group-head {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.score-card {
		padding: 16px;
		text-align: center;
	}
	.points {
		font-family: var(--display);
		font-size: 2rem;
		color: var(--good);
	}
</style>
