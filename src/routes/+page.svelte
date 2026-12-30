<script>
	import { onMount } from 'svelte';
	import Photo from '#lib/components/Photo.svelte';
	import { events } from '#lib/data/events.js';
	import { projects } from '#lib/data/projects.js';

	let { data } = $props();
	let logoElement;
	let backgroundVideo;
	let brandWidth = $state(0);
	let autoplayVideo = $state(false);

	onMount(() => {
		document.body.classList.add('page-background-active');
		const observer = new ResizeObserver(([entry]) => {
			brandWidth = entry.contentRect.width;
		});
		observer.observe(logoElement);

		const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
		const updateVideoPlayback = () => {
			autoplayVideo = !motionPreference.matches;
			if (motionPreference.matches) {
				backgroundVideo.pause();
			} else {
				backgroundVideo.play().catch((error) => {
					console.error('Unable to play the home background video.', error);
				});
			}
		};
		updateVideoPlayback();
		motionPreference.addEventListener('change', updateVideoPlayback);

		return () => {
			observer.disconnect();
			motionPreference.removeEventListener('change', updateVideoPlayback);
			document.body.classList.remove('page-background-active');
		};
	});

	// The three events on the Home page.
	const find = (slug) => events.find((event) => event.slug === slug);
	const nextEvents = [
		find('sundays-at-beit-softronic'),
		{ ...find('food-festival'), category: 'Festival' },
		{ ...find('exhibition'), category: 'Exhibition' }
	];

	const featuredProjects = projects.slice(0, 4);
	const latestNews = $derived(data.latestNews);
</script>

<svelte:head>
	<title>Beit Kultur</title>
</svelte:head>

<div class="home-page">
	<div class="page-background" aria-hidden="true">
		<video
			class="background-video"
			bind:this={backgroundVideo}
			autoplay={autoplayVideo}
			muted
			loop
			playsinline
			preload="metadata"
			poster="/images/home-background-poster.jpg"
		>
			<source src="/videos/home-background.mp4" type="video/mp4" />
		</video>
	</div>

<section class="hero">
	<p class="eyebrow">Beit Kultur · Stockholm</p>
	<div class="brand" style={brandWidth ? `--brand-width: ${brandWidth}px` : undefined}>
		<h1 class="big-logo" bind:this={logoElement}><span>BEIT</span><span>KULTUR</span></h1>
	</div>
	<div class="hero-bottom">
		<p class="tagline">A non-profit community that makes culture.</p>
		<div class="buttons">
			<a href="/donate" class="button donate">Donate</a>
			<a href="/get-involved" class="button button-second">Get involved</a>
		</div>
	</div>
</section>

<section class="work-section" aria-labelledby="featured-work-heading">
	<div class="section-heading">
		<h2 id="featured-work-heading">Featured work</h2>
		<a href="/projects" class="section-link">View all projects</a>
	</div>
	<ul class="work-grid">
		{#each featuredProjects as project}
			<li class="work-card">
				<a href="/projects">
					<div class="work-media">
						<Photo file={project.poster} ratio="4 / 3" />
						<span class="view-work">View project</span>
					</div>
					<div class="work-copy">
						<h3>{project.title}</h3>
						<p>{project.artForm} · {project.year}</p>
					</div>
				</a>
			</li>
		{/each}
	</ul>
</section>

<section class="box who" id="who-we-are" aria-labelledby="who-we-are-heading">
	<h2 id="who-we-are-heading">Who we are</h2>
	<div class="who-copy">
		<p class="who-lead">A space for diverse voices.</p>
		<p>Beit Kultur is a grassroots, non-profit cultural association in Stockholm, run by volunteers.</p>
		<p>We create culture together: live sets, poetry, film and visual art.</p>
		<p>Everyone is welcome: artists, audiences of all ages, volunteers and partners.</p>
		<p><strong>This is Beit Kultur.</strong></p>
		<a href="/about" class="link">Read about our mission</a>
	</div>
</section>

<section id="next-events" class="home-section" aria-labelledby="next-events-heading">
	<div class="section-heading">
		<h2 id="next-events-heading">Next events</h2>
		<a href="/events" class="section-link">See all events</a>
	</div>
	<ul class="event-grid">
		{#each nextEvents as event}
			<li class="event-card">
				<a href="/events/{event.slug}">
					<div class="event-media">
						<Photo file={event.image} ratio="4 / 3" />
					</div>
					<div class="event-copy">
						<p>{event.day} {event.month} · {event.category}</p>
						<h3>{event.title}</h3>
						<span class="view-work">Read more</span>
					</div>
				</a>
			</li>
		{/each}
	</ul>
</section>

<section id="latest-news" class="home-section" aria-labelledby="latest-news-heading">
	<div class="section-heading">
		<h2 id="latest-news-heading">Latest news</h2>
		<a href="/news" class="section-link">All news</a>
	</div>
	<ul class="news">
		{#each latestNews as post}
			<li>
				<p class="muted">{post.date}</p>
				<a href="/news/{post.id}">{post.title}</a>
			</li>
		{/each}
	</ul>
</section>
</div>

<style>
	.home-page {
		position: relative;
		isolation: isolate;
	}

	.page-background {
		position: fixed;
		z-index: -1;
		inset: 0;
		width: 100vw;
		height: 100vh;
		overflow: hidden;
		background: var(--bg);
		pointer-events: none;
	}

	.page-background::after {
		position: absolute;
		inset: 0;
		background: rgba(250, 248, 242, 0.62);
		content: '';
	}

	.background-video {
		position: fixed;
		inset: 0;
		display: block;
		width: 100vw;
		height: 100vh;
		object-fit: cover;
	}

	section {
		margin-bottom: 4rem;
	}

	.hero {
		padding: 1rem 0 2rem;
		margin-bottom: 2rem;
	}

	.hero-bottom {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 2rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--card-border);
	}

	.eyebrow {
		margin-bottom: 1rem;
		font-size: 0.875rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.big-logo {
		display: flex;
		flex-direction: column;
		font-family: var(--font-brand);
		font-weight: 900;
		font-size: clamp(2.8rem, 15vw, 9rem);
		line-height: 0.9;
		margin-bottom: 0.25rem;
		width: max-content;
	}

	.big-logo span:last-child {
		font-style: italic;
	}

	.brand {
		width: var(--brand-width, max-content);
		max-width: 100%;
		margin-bottom: 1.25rem;
	}

	.tagline {
		max-width: 14ch;
		font-size: clamp(1.25rem, 2.5vw, 2rem);
		font-weight: 800;
		line-height: 1.15;
		margin: 0;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.who {
		display: grid;
		grid-template-columns: minmax(12rem, 0.75fr) minmax(0, 1.25fr);
		gap: 1rem clamp(1.5rem, 5vw, 4rem);
		align-items: start;
		background: var(--text);
		color: var(--bg);
	}

	.who h2 {
		grid-column: 1;
		font-size: clamp(2.5rem, 5vw, 4rem);
		font-weight: 800;
	}

	.who-copy {
		grid-column: 2;
		grid-row: 1 / span 2;
	}

	.who-copy p {
		max-width: 58ch;
	}

	.who-copy p:last-of-type {
		margin-bottom: 0.5rem;
	}

	.who-copy .who-lead {
		max-width: 16ch;
		font-size: clamp(1.75rem, 3.5vw, 2.75rem);
		font-weight: 700;
		line-height: 1.15;
	}

	.who .link {
		color: var(--lime);
	}

	.who a:focus-visible {
		outline-color: var(--lime);
	}

	.section-heading {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 0.75rem;
		border-bottom: 1px solid var(--card-border);
	}

	.section-heading h2 {
		margin: 0;
	}

	.section-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		white-space: nowrap;
	}

	.link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	.work-grid,
	.event-grid {
		display: grid;
		list-style: none;
		margin: 1.5rem 0 0;
		padding: 0;
	}

	.work-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 2.5rem 1.5rem;
	}

	.event-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 3.5rem 1.5rem;
	}

	.work-card a,
	.event-card a {
		display: block;
		text-decoration: none;
	}

	.work-media,
	.event-media {
		position: relative;
		overflow: hidden;
		background: var(--text);
	}

	.work-media :global(img),
	.work-media :global(.placeholder),
	.event-media :global(img),
	.event-media :global(.placeholder) {
		transition: transform 250ms ease;
	}

	.work-card a:hover .work-media :global(img),
	.event-card a:hover .event-media :global(img) {
		transform: scale(1.025);
	}

	.work-copy,
	.event-copy {
		padding-top: 0.9rem;
	}

	.work-copy h3,
	.event-copy h3 {
		margin-bottom: 0.35rem;
	}

	.work-copy p,
	.event-copy p {
		margin-bottom: 0.35rem;
		font-size: 0.875rem;
		font-weight: 800;
		text-transform: uppercase;
	}

	.view-work {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		transition:
			opacity 220ms var(--ease-out),
			transform 220ms var(--ease-out);
	}

	@media (hover: hover) and (pointer: fine) {
		.work-card .view-work,
		.event-card .view-work {
			opacity: 0;
			transform: translateY(6px);
		}

		.work-card a:hover .view-work,
		.work-card a:focus-visible .view-work,
		.event-card a:hover .view-work,
		.event-card a:focus-visible .view-work {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.news {
		list-style: none;
		margin: 0 0 1.5rem;
		padding: 0;
	}

	.news li {
		display: grid;
		grid-template-columns: minmax(8rem, 0.4fr) minmax(0, 1fr);
		align-items: center;
		border-bottom: 1px solid var(--card-border);
		padding: 0.75rem 0;
	}

	.news p {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.news a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 1.25rem;
		font-weight: 800;
	}

	@media (max-width: 800px) {
		.hero-bottom {
			align-items: flex-start;
			flex-direction: column;
		}

		.work-grid,
		.event-grid {
			grid-template-columns: 1fr;
		}

		.who {
			grid-template-columns: 1fr;
		}

		.who h2,
		.who-copy {
			grid-column: 1;
			grid-row: auto;
		}
	}

	@media (max-width: 600px) {
		.buttons {
			flex-direction: column;
		}

		.buttons .button {
			justify-content: space-between;
			text-align: center;
		}

		.section-heading {
			align-items: flex-end;
		}

		.news li {
			grid-template-columns: 1fr;
			gap: 0.25rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.work-media :global(img),
		.work-media :global(.placeholder),
		.event-media :global(img),
		.event-media :global(.placeholder) {
			transition: none;
		}

		.work-card a:hover .work-media :global(img),
		.event-card a:hover .event-media :global(img) {
			transform: none;
		}
	}
</style>
