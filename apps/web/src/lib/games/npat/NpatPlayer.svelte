<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import SittingOut from '$lib/components/SittingOut.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { PlayerViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import { CATEGORIES, MAX_ANSWER_LENGTH, type NpatView } from '@games/npat';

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
	const view = $derived(raw as NpatView);
	const you = $derived(view.you);
	const m = t.npat;
	const g = t.games;
	const next = () => onaction({ type: 'next' });

	let inputs = $state<string[]>(CATEGORIES.map(() => ''));
	$effect(() => {
		view.round;
		inputs = CATEGORIES.map(() => '');
	});

	function submit(e: SubmitEvent) {
		e.preventDefault();
		onaction({ type: 'submit', answers: [...inputs] });
	}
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
		<div class="head-row">
			<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
			{#if view.letter}<span class="letter-badge">{view.letter}</span>{/if}
		</div>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		{#if !you}
			<p class="waiting card">{g.done(view.doneCount, view.expectedCount)}</p>
		{:else if you.submitted}
			<p class="waiting card">{g.lockedIn}</p>
		{:else}
			<form class="fields" onsubmit={submit}>
				{#each view.categories as cat, i (cat)}
					<label class="field">
						<span>{cat}</span>
						<input
							class="input"
							type="text"
							bind:value={inputs[i]}
							maxlength={MAX_ANSWER_LENGTH}
							placeholder="{view.letter ?? ''}…"
							autocomplete="off"
						/>
					</label>
				{/each}
				<button class="btn primary">{m.submitAll}</button>
			</form>
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'review'}
		<div class="head-row">
			<p class="kicker">{m.reviewTitle}</p>
			{#if view.letter}<span class="letter-badge">{view.letter}</span>{/if}
		</div>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		<p class="hint">{m.reviewHint}</p>
		<div class="review-list">
			{#each view.review as cat, ci (cat.category)}
				{#if cat.entries.some((e) => e.validLetter)}
					<div class="card rev-cat">
						<h3>{cat.category}</h3>
						{#each cat.entries.filter((e) => e.validLetter) as entry (entry.player.id)}
							<div class="rev-row">
								<span class="rev-text">
									<strong>{entry.text}</strong>
									<small class="muted">· {entry.player.name}</small>
								</span>
								{#if you && entry.player.id !== youId && !you.ready}
									<button
										class="btn small"
										class:flagged={entry.flaggedByYou}
										onclick={() => onaction({ type: 'flag', targetId: entry.player.id, category: ci })}
									>
										{entry.flaggedByYou ? m.challenged : m.challenge}
										{#if entry.flags > 0}({entry.flags}){/if}
									</button>
								{:else if entry.flags > 0}
									<span class="muted">{m.flags(entry.flags)}</span>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			{/each}
		</div>
		{#if you && !you.ready}
			<button class="btn primary" onclick={() => onaction({ type: 'ready' })}>{m.ready}</button>
		{:else if you}
			<p class="waiting card">{m.readyDone}</p>
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'result'}
		<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		{#if you}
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
		gap: 14px;
	}
	.center {
		display: grid;
		gap: 14px;
		justify-items: center;
		padding: 24px 0;
		text-align: center;
	}
	.head-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.kicker {
		font-weight: 700;
		color: var(--gold);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		font-size: 0.9rem;
	}
	.letter-badge {
		padding: 4px 14px;
		border-radius: var(--radius-sm);
		background: var(--gold);
		--ink: var(--indigo);
		color: var(--ink);
		font-family: var(--display);
		font-size: 1.5rem;
	}
	.huge {
		font-size: clamp(2.4rem, 10vw, 3.5rem);
	}
	.fields {
		display: grid;
		gap: 10px;
	}
	.field {
		display: grid;
		gap: 4px;
		font-weight: 700;
	}
	.waiting {
		padding: 18px;
		font-weight: 750;
		text-align: center;
	}
	.hint {
		font-size: 0.95rem;
		color: var(--ink-soft);
	}
	.review-list {
		display: grid;
		gap: 10px;
	}
	.rev-cat {
		display: grid;
		gap: 8px;
		padding: 14px;
	}
	.rev-cat h3 {
		font-size: 0.95rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-soft);
	}
	.rev-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.rev-text {
		overflow-wrap: anywhere;
	}
	.flagged {
		background: var(--madder);
		color: var(--starch);
	}
	.score-card {
		padding: 18px;
		text-align: center;
	}
	.points {
		font-family: var(--display);
		font-size: 2.2rem;
		color: var(--good);
	}
</style>
