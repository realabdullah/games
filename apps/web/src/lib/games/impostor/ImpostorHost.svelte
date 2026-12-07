<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import Leaderboard from '$lib/components/Leaderboard.svelte';
	import Motif from '$lib/components/Motif.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { HostViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import type { ImpostorView } from '@games/impostor';

	let { view: raw, clockOffset, onaction, onplayagain, onendgame }: HostViewProps = $props();
	const view = $derived(raw as ImpostorView);
	const m = t.impostor;
	const g = t.games;
	const next = () => onaction({ type: 'next' });
</script>

<section class="host">
	{#if view.phase === 'intro'}
		<div class="center">
			<p class="kicker">{g.roundOf(1, view.rounds)}</p>
			<h2 class="title">Impostor</h2>
			<p class="big">{m.howTo}</p>
			<div class="timer">
				<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
			</div>
			<button class="btn" onclick={next}>{g.startNow}</button>
		</div>
	{:else if view.phase === 'clue'}
		<header class="top">
			<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
			<p class="count" aria-live="polite">{g.done(view.doneCount, view.expectedCount)}</p>
		</header>
		{#if view.category}<h2 class="prompt">{m.category(view.category)}</h2>{/if}
		<p class="big muted">{m.giveClue}</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
		<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
	{:else if view.phase === 'vote'}
		<header class="top">
			<p class="kicker">{view.category ? m.category(view.category) : g.roundOf(view.round + 1, view.rounds)}</p>
			<p class="count" aria-live="polite">{g.done(view.doneCount, view.expectedCount)}</p>
		</header>
		<h2 class="prompt">{m.whoIsImpostor}</h2>
		<div class="clues">
			{#each view.clues as entry (entry.player.id)}
				<div class="card clue-card">
					<div class="who">
						<span class="avatar" aria-hidden="true"><Motif id={entry.player.avatar} /></span>
						<strong>{entry.player.name}</strong>
					</div>
					<p class="clue-text">{entry.clue ? `“${entry.clue}”` : m.noClue}</p>
				</div>
			{/each}
		</div>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
		<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
	{:else if view.phase === 'result' && view.result}
		{@const r = view.result}
		<header class="top">
			<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		</header>
		<div class="card verdict" class:caught={r.caught} class:escaped={!r.caught}>
			<div class="imp-row">
				<span class="avatar big-av" aria-hidden="true"><Motif id={r.impostor.avatar} /></span>
				<h2 class="verdict-title">
					{r.caught ? m.caught(r.impostor.name) : m.escaped(r.impostor.name)}
				</h2>
			</div>
			<div class="words">
				<div class="word-box">
					<span class="label">{m.crewWord}</span>
					<strong>{r.word}</strong>
				</div>
				<div class="word-box decoy">
					<span class="label">{m.impostorWord}</span>
					<strong>{r.decoy}</strong>
				</div>
			</div>
		</div>
		<div class="tally">
			{#each r.tally as row (row.player.id)}
				<div class="card tally-row" class:is-imp={row.isImpostor}>
					<span class="avatar" aria-hidden="true"><Motif id={row.player.avatar} /></span>
					<strong>{row.player.name}</strong>
					<span class="votes">{m.votes(row.votes)}</span>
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
		font-size: clamp(2rem, 4.5vw, 3.6rem);
	}
	.clues {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 14px;
	}
	.clue-card {
		display: grid;
		gap: 8px;
		padding: 16px 20px;
	}
	.who {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 1.1rem;
	}
	.avatar {
		font-size: 1.6em;
		line-height: 1;
	}
	.big-av {
		font-size: 2.6em;
	}
	.clue-text {
		font-size: clamp(1.25rem, 2.2vw, 1.8rem);
		font-weight: 800;
		overflow-wrap: anywhere;
	}
	.verdict {
		display: grid;
		gap: 18px;
		padding: clamp(20px, 3vw, 32px);
		box-shadow: var(--shadow-lg);
	}
	.verdict.caught {
		border-left: 8px solid var(--good);
	}
	.verdict.escaped {
		border-left: 8px solid var(--madder);
	}
	.imp-row {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.verdict-title {
		font-size: clamp(1.8rem, 4vw, 3rem);
	}
	.words {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 14px;
	}
	.word-box {
		display: grid;
		gap: 4px;
		padding: 12px 16px;
		border: var(--stitch);
		border-radius: var(--radius-sm);
		font-size: clamp(1.15rem, 2vw, 1.5rem);
	}
	.word-box.decoy {
		background: color-mix(in oklab, var(--gold), white 75%);
	}
	.label {
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		color: var(--ink-soft);
	}
	.tally {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}
	.tally-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 16px;
		font-size: 1.1rem;
	}
	.tally-row.is-imp {
		background: var(--gold);
		--ink: var(--indigo);
		--ink-soft: var(--faded);
		color: var(--ink);
	}
	.votes {
		color: var(--ink-soft);
		font-weight: 700;
	}
	footer {
		display: flex;
		justify-content: center;
	}
</style>
