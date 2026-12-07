<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import Leaderboard from '$lib/components/Leaderboard.svelte';
	import Motif from '$lib/components/Motif.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { HostViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import type { NpatView } from '@games/npat';

	let { view: raw, clockOffset, onaction, onplayagain, onendgame }: HostViewProps = $props();
	const view = $derived(raw as NpatView);
	const m = t.npat;
	const g = t.games;
	const next = () => onaction({ type: 'next' });
</script>

<section class="host">
	{#if view.phase === 'intro'}
		<div class="center">
			<p class="kicker">{g.roundOf(1, view.rounds)}</p>
			<h2 class="title">Name, Place, Animal, Thing</h2>
			<p class="big">{m.howTo}</p>
			<div class="timer">
				<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
			</div>
			<button class="btn" onclick={next}>{g.startNow}</button>
		</div>
	{:else if view.phase === 'write'}
		<header class="top">
			<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
			<p class="count" aria-live="polite">{g.done(view.doneCount, view.expectedCount)}</p>
		</header>
		<div class="center">
			<div class="letter-tile card">{view.letter}</div>
			<p class="big">{m.fillOnPhone}</p>
			<div class="cats">
				{#each view.categories as cat (cat)}
					<span class="cat-pill">{cat}</span>
				{/each}
			</div>
		</div>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
		<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
	{:else if view.phase === 'review' || view.phase === 'result'}
		<header class="top">
			<p class="kicker">
				{g.roundOf(view.round + 1, view.rounds)} · {view.letter ? m.letterIs(view.letter) : ''}
			</p>
			{#if view.phase === 'review'}
				<p class="count" aria-live="polite">{g.done(view.doneCount, view.expectedCount)}</p>
			{/if}
		</header>
		{#if view.phase === 'review'}
			<p class="big">{m.reviewHint}</p>
		{/if}
		{#if view.review.every((c) => c.entries.length === 0)}
			<p class="big muted">{m.noValidAnswers}</p>
		{:else}
			<div class="grid">
				{#each view.review as cat (cat.category)}
					<div class="card cat-card">
						<h3 class="cat-title">{cat.category}</h3>
						{#if cat.entries.length === 0}
							<p class="muted">—</p>
						{:else}
							<ul class="entries">
								{#each cat.entries as e (e.player.id)}
									<li class:bad={!e.validLetter || e.rejected}>
										<span class="who">
											<span class="avatar" aria-hidden="true"><Motif id={e.player.avatar} /></span>
											<span>{e.player.name}</span>
										</span>
										<strong class="ans">{e.text}</strong>
										{#if view.phase === 'review'}
											{#if !e.validLetter}
												<span class="tag bad">{m.wrongLetter}</span>
											{:else if e.flags > 0}
												<span class="tag warn">{m.flags(e.flags)}</span>
											{/if}
										{:else if e.rejected}
											<span class="tag bad">{m.rejected}</span>
										{:else if e.points > 0}
											<span class="tag good">{g.points(e.points)}</span>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
		{#if view.phase === 'review'}
			<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
			<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
		{:else}
			<Leaderboard entries={view.leaderboard} limit={5} large />
			<footer><button class="btn primary" onclick={next}>{g.next}</button></footer>
		{/if}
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
		padding: 3vh 0;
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
		font-size: clamp(2.6rem, 6.5vw, 4.8rem);
	}
	.big {
		font-size: clamp(1.35rem, 2.4vw, 2rem);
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
	.letter-tile {
		width: clamp(100px, 16vw, 160px);
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		font-family: var(--display);
		font-size: clamp(4rem, 9vw, 6.5rem);
		background: var(--gold);
		--ink: var(--indigo);
		color: var(--ink);
		box-shadow: var(--shadow-lg);
	}
	.cats {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px;
	}
	.cat-pill {
		padding: 6px 14px;
		border: var(--stitch);
		border-radius: var(--radius-sm);
		font-weight: 700;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 14px;
	}
	.cat-card {
		display: grid;
		align-content: start;
		gap: 10px;
		padding: 16px;
	}
	.cat-title {
		font-size: 1.1rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-soft);
	}
	.entries {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.entries li {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-top: 6px;
		border-top: 1px dashed color-mix(in oklab, var(--line), transparent 65%);
	}
	.entries li.bad .ans {
		text-decoration: line-through;
		opacity: 0.6;
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.9rem;
		color: var(--ink-soft);
	}
	.avatar {
		font-size: 1.25em;
		line-height: 1;
	}
	.ans {
		margin-left: auto;
		overflow-wrap: anywhere;
		text-align: right;
	}
	.tag {
		font-size: 0.85rem;
		font-weight: 800;
		white-space: nowrap;
	}
	.tag.good {
		color: var(--good);
	}
	.tag.bad {
		color: var(--danger);
	}
	.tag.warn {
		color: var(--warn);
	}
	footer {
		display: flex;
		justify-content: center;
	}
</style>
