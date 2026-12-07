<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import Motif from '$lib/components/Motif.svelte';
	import SittingOut from '$lib/components/SittingOut.svelte';
	import TextAnswer from '$lib/components/TextAnswer.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { PlayerViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import { MAX_CLUE_LENGTH, type ImpostorView } from '@games/impostor';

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
	const view = $derived(raw as ImpostorView);
	const you = $derived(view.you);
	const m = t.impostor;
	const g = t.games;
	const next = () => onaction({ type: 'next' });
	const nameOf = (id: string | null) => view.players.find((p) => p.id === id)?.name ?? '';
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
	{:else if view.phase === 'clue'}
		<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		{#if you && !audience && you.secretWord}
			<div class="card secret">
				{#if view.category}<span class="cat">{m.category(view.category)}</span>{/if}
				<span class="sub">{m.yourWord}</span>
				<strong class="word">{you.secretWord}</strong>
			</div>
			{#if you.clue}
				<p class="waiting card">{m.clueIn(you.clue)}</p>
			{:else}
				{#if you.clueRejected}<p class="warn">{m.dontSayWord}</p>{/if}
				<TextAnswer
					label={m.giveClue}
					maxLength={MAX_CLUE_LENGTH}
					placeholder={m.cluePlaceholder}
					onsubmit={(text) => onaction({ type: 'clue', text })}
				/>
			{/if}
		{:else}
			<p class="waiting card">{g.done(view.doneCount, view.expectedCount)}</p>
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'vote'}
		<p class="kicker">{view.category ? m.category(view.category) : m.whoIsImpostor}</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} />
		{#if you?.vote}
			<p class="waiting card">{m.votedFor(nameOf(you.vote))}</p>
		{:else if you}
			<p class="label">{m.whoIsImpostor}</p>
			<div class="choices">
				{#each view.clues.filter((c) => c.player.id !== youId) as entry (entry.player.id)}
					<button
						class="choice card"
						onclick={() => onaction({ type: 'vote', targetId: entry.player.id })}
					>
						<div class="who">
							<span class="avatar" aria-hidden="true"><Motif id={entry.player.avatar} /></span>
							<strong>{entry.player.name}</strong>
						</div>
						<span class="clue">{entry.clue ? `“${entry.clue}”` : m.noClue}</span>
					</button>
				{/each}
			</div>
		{/if}
		{#if canControl}<button class="btn ghost small" onclick={next}>{g.skip}</button>{/if}
	{:else if view.phase === 'result' && view.result}
		{@const r = view.result}
		<div class="card verdict">
			<h2>{r.caught ? m.caught(r.impostor.name) : m.escaped(r.impostor.name)}</h2>
			<p>{m.crewWord}: <strong>{r.word}</strong> · {m.impostorWord}: <strong>{r.decoy}</strong></p>
			{#if you && !audience && you.points > 0}
				<p class="points">{g.points(you.points)}</p>
			{/if}
		</div>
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
	.secret {
		display: grid;
		gap: 4px;
		justify-items: center;
		padding: 18px;
		text-align: center;
		background: var(--gold);
		--ink: var(--indigo);
		--ink-soft: var(--faded);
		color: var(--ink);
	}
	.cat {
		font-size: 0.85rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}
	.sub {
		font-size: 0.95rem;
		font-weight: 650;
	}
	.word {
		font-family: var(--display);
		font-weight: 400;
		font-size: clamp(1.8rem, 7vw, 2.5rem);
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
		font-size: 1.2rem;
	}
	.choices {
		display: grid;
		gap: 10px;
	}
	.choice {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
		text-align: left;
		cursor: pointer;
	}
	.who {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.avatar {
		font-size: 1.5em;
		line-height: 1;
	}
	.clue {
		font-weight: 750;
		overflow-wrap: anywhere;
		text-align: right;
	}
	.verdict {
		display: grid;
		gap: 10px;
		padding: 20px;
		text-align: center;
	}
	.points {
		font-family: var(--display);
		font-size: 2rem;
		color: var(--good);
	}
</style>
