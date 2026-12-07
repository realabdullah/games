<script lang="ts">
	import FinalScores from '$lib/components/FinalScores.svelte';
	import Leaderboard from '$lib/components/Leaderboard.svelte';
	import Motif from '$lib/components/Motif.svelte';
	import Timer from '$lib/components/Timer.svelte';
	import type { HostViewProps } from '$lib/games/types';
	import { t } from '$lib/i18n';
	import type { SameBrainView } from '@games/samebrain';

	let { view: raw, clockOffset, onaction, onplayagain, onendgame }: HostViewProps = $props();
	const view = $derived(raw as SameBrainView);
	const m = t.samebrain;
	const g = t.games;
	const next = () => onaction({ type: 'next' });
</script>

<section class="host">
	{#if view.phase === 'intro'}
		<div class="center">
			<p class="kicker">{g.roundOf(1, view.rounds)}</p>
			<h2 class="title">Same Brain</h2>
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
		<h2 class="prompt">{view.prompt}</h2>
		<p class="big muted">{m.writeOnPhone}</p>
		<Timer endsAt={view.endsAt} durationMs={view.durationMs} {clockOffset} large />
		<footer><button class="btn ghost small" onclick={next}>{g.skip}</button></footer>
	{:else if view.phase === 'result'}
		<header class="top">
			<p class="kicker">{g.roundOf(view.round + 1, view.rounds)}</p>
		</header>
		<h2 class="prompt">{view.prompt}</h2>
		<div class="groups">
			{#each view.groups as group (group.text + group.players.map((p) => p.id).join(','))}
				<div class="card group" class:hive={group.isHiveMind} class:solo={group.pointsEach === 0}>
					<div class="group-head">
						<strong class="ans">{group.text}</strong>
						{#if group.isHiveMind}
							<span class="badge">{m.hiveMind}</span>
						{:else if group.pointsEach > 0}
							<span class="pts">{g.points(group.pointsEach)}</span>
						{:else}
							<span class="muted">{m.loneWolf}</span>
						{/if}
					</div>
					<div class="who">
						{#each group.players as player (player.id)}
							<span class="chip">
								<span class="avatar" aria-hidden="true"><Motif id={player.avatar} /></span>
								{player.name}
							</span>
						{/each}
					</div>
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
	.groups {
		display: grid;
		gap: 12px;
	}
	.group {
		display: grid;
		gap: 10px;
		padding: 16px 20px;
	}
	.group.hive {
		background: var(--gold);
		--ink: var(--indigo);
		--ink-soft: var(--faded);
		color: var(--ink);
	}
	.group.solo {
		opacity: 0.82;
	}
	.group-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
	}
	.ans {
		font-size: clamp(1.3rem, 2.5vw, 2rem);
		overflow-wrap: anywhere;
	}
	.badge,
	.pts {
		font-weight: 800;
		font-size: 1.1rem;
		white-space: nowrap;
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 14px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 650;
	}
	.avatar {
		font-size: 1.35em;
		line-height: 1;
	}
	footer {
		display: flex;
		justify-content: center;
	}
</style>
