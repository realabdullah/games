<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import Leaderboard from '$lib/components/Leaderboard.svelte';
	import Motif from '$lib/components/Motif.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { HostViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import type { FakeItView } from '@games/fakeit';

	let { view: raw, clockOffset, onaction, onplayagain, onendgame }: HostViewProps = $props();
	const view = $derived(raw as FakeItView);
	const m = t.fakeit;
	const g = t.games;
	const next = () => onaction({ type: 'next' });
</script>

<section class="host">
	{#if view.phase === 'intro'}
		<div class="center">
			<p class="kicker">{g.roundOf(1, view.rounds)}</p>
			<h2 class="title">Fake It</h2>
			<p class="big">{m.howTo}</p>
			<div class="timer">
				<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
			</div>
			<button class="btn" onclick={next}>{g.startNow}</button>
		</div>
	{:else if view.phase === 'write'}
		<header class="top">
			<p class="kicker">
				{g.roundOf(view.round + 1, view.rounds)}{view.category ? ` · ${view.category}` : ''}
			</p>
			<p class="count" aria-live="polite">{g.done(view.doneCount, view.expectedCount)}</p>
		</header>
		<h2 class="prompt">{view.prompt}</h2>
		<p class="big muted">{m.writeOnPhone}</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
		<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
	{:else if view.phase === 'vote'}
		<header class="top">
			<p class="kicker">
				{g.roundOf(view.round + 1, view.rounds)}{view.category ? ` · ${view.category}` : ''}
			</p>
			<p class="count" aria-live="polite">{g.done(view.doneCount, view.expectedCount)}</p>
		</header>
		<h2 class="prompt">{view.prompt}</h2>
		<div class="options">
			{#each view.options as opt (opt.id)}
				<div class="card opt">{opt.text}</div>
			{/each}
		</div>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
		<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
	{:else if view.phase === 'result'}
		<header class="top">
			<p class="kicker">
				{g.roundOf(view.round + 1, view.rounds)}{view.category ? ` · ${view.category}` : ''}
			</p>
		</header>
		<h2 class="prompt">{view.prompt}</h2>
		<div class="reveal-list">
			{#each view.reveal as item (item.id)}
				<div class="card rev" class:truth={item.isTruth}>
					<div class="rev-head">
						<strong class="rev-text">{item.text}</strong>
						{#if item.isTruth}
							<span class="truth-pill">{m.truthBadge}</span>
						{:else if item.authors.length > 0}
							<span class="authors">
								{m.writtenBy(item.authors.map((a) => a.name).join(', '))}
							</span>
						{/if}
					</div>
					{#if item.voters.length > 0}
						<div class="voters">
							{#each item.voters as v (v.id)}
								<span class="voter">
									<span class="avatar" aria-hidden="true"><Motif id={v.avatar} /></span>
									{v.name}
								</span>
							{/each}
						</div>
					{/if}
				</div>
			{/each}
		</div>
		<Leaderboard entries={view.leaderboard} limit={5} large />
		<footer><button class="btn primary" onclick={next}>{g.next}</button></footer>
	{:else if view.phase === 'final'}
		<FinalScores leaderboard={view.leaderboard} canControl large {onplayagain} {onendgame} />
	{/if}
</section>

<style>
	.host {
		display: grid;
		gap: clamp(16px, 2.5vw, 28px);
	}
	.center {
		display: grid;
		gap: 16px;
		justify-items: center;
		padding: 4vh 0;
		text-align: center;
	}
	.timer {
		width: min(100%, 600px);
	}
	.kicker {
		font-weight: 700;
		color: var(--gold);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		font-size: clamp(1rem, 1.6vw, 1.3rem);
	}
	.title {
		font-size: clamp(3rem, 8vw, 5.5rem);
	}
	.big {
		font-size: clamp(1.4rem, 2.6vw, 2.2rem);
		font-family: var(--display);
		font-weight: 400;
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
	}
	.count {
		font-size: clamp(1.1rem, 2vw, 1.6rem);
		font-weight: 750;
	}
	.prompt {
		font-size: clamp(1.8rem, 4vw, 3.2rem);
	}
	.options {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 14px;
	}
	.opt {
		padding: 18px 22px;
		font-size: clamp(1.25rem, 2.2vw, 1.8rem);
		font-weight: 800;
		overflow-wrap: anywhere;
	}
	.reveal-list {
		display: grid;
		gap: 12px;
	}
	.rev {
		display: grid;
		gap: 10px;
		padding: 16px 20px;
	}
	.rev.truth {
		background: var(--gold);
		--ink: var(--indigo);
		--ink-soft: var(--faded);
		color: var(--ink);
		box-shadow: var(--shadow-lg);
	}
	.rev-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 10px;
	}
	.rev-text {
		font-size: clamp(1.25rem, 2.4vw, 1.9rem);
		overflow-wrap: anywhere;
	}
	.truth-pill {
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	.authors {
		color: var(--ink-soft);
		font-weight: 700;
	}
	.voters {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 14px;
	}
	.voter {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 650;
	}
	.avatar {
		font-size: 1.3em;
		line-height: 1;
	}
	footer {
		display: flex;
		justify-content: center;
	}
</style>
