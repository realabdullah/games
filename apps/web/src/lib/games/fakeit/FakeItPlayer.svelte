<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import SittingOut from '$lib/components/SittingOut.svelte';
	import TextAnswer from '$lib/components/TextAnswer.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { PlayerViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import { MAX_LIE_LENGTH, type FakeItView } from '@games/fakeit';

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
	const view = $derived(raw as FakeItView);
	const you = $derived(view.you);
	const m = t.fakeit;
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
		<p class="kicker">
			{g.roundOf(view.round + 1, view.rounds)}{view.category ? ` · ${view.category}` : ''}
		</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		<h2 class="prompt">{view.prompt}</h2>
		{#if !you || audience}
			<p class="waiting card">{g.done(view.doneCount, view.expectedCount)}</p>
		{:else if you.submitted}
			<p class="waiting card">{you.myLie ? m.lieIn(you.myLie) : g.lockedIn}</p>
		{:else}
			{#if you.matchedTruth}<p class="warn">{m.tooClose}</p>{/if}
			{#key view.round}
				<TextAnswer
					label={m.yourLie}
					maxLength={MAX_LIE_LENGTH}
					placeholder={m.placeholder}
					onsubmit={(text) => onaction({ type: 'lie', text })}
				/>
			{/key}
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'vote'}
		<p class="kicker">
			{g.roundOf(view.round + 1, view.rounds)}{view.category ? ` · ${view.category}` : ''}
		</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		<h2 class="prompt">{view.prompt}</h2>
		{#if you?.vote}
			<p class="waiting card">{m.voted}</p>
		{:else if you}
			<p class="label">{m.spotTruth}</p>
			<div class="options">
				{#each view.options as opt (opt.id)}
					<button
						class="opt card"
						disabled={opt.isYours}
						onclick={() => onaction({ type: 'vote', optionId: opt.id })}
					>
						<span>{opt.text}</span>
						{#if opt.isYours}<small class="yours">{m.yours}</small>{/if}
					</button>
				{/each}
			</div>
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'result'}
		<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		<div class="reveal-list">
			{#each view.reveal as item (item.id)}
				<div class="card rev" class:truth={item.isTruth}>
					<strong>{item.text}</strong>
					{#if item.isTruth}
						<span class="badge">{m.truthBadge}</span>
					{:else if item.authors.length > 0}
						<span class="muted">{m.writtenBy(item.authors.map((a) => a.name).join(', '))}</span>
					{/if}
				</div>
			{/each}
		</div>
		{#if you && !audience && you.points > 0}
			<div class="card score-card">
				<p class="points">{g.points(you.points)}</p>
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
		font-size: clamp(1.35rem, 5.2vw, 1.9rem);
	}
	.warn {
		color: var(--danger);
		font-weight: 750;
	}
	.waiting {
		padding: 18px;
		font-weight: 750;
		text-align: center;
	}
	.label {
		font-weight: 800;
		font-size: 1.15rem;
	}
	.options {
		display: grid;
		gap: 10px;
	}
	.opt {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 16px;
		font-size: 1.15rem;
		font-weight: 750;
		text-align: left;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	.opt:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.yours {
		font-size: 0.8rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-soft);
	}
	.reveal-list {
		display: grid;
		gap: 10px;
	}
	.rev {
		display: grid;
		gap: 4px;
		padding: 14px 16px;
	}
	.rev.truth {
		background: var(--gold);
		--ink: var(--indigo);
		--ink-soft: var(--faded);
		color: var(--ink);
	}
	.badge {
		font-weight: 800;
		text-transform: uppercase;
		font-size: 0.85rem;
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
