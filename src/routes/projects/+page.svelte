<script>
	import { onMount } from 'svelte';
	import { projects } from '#lib/data/projects.js';

	let autoplayVideo = $state(false);

	onMount(() => {
		const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
		const projectVideos = document.querySelectorAll('.project-video');
		const updateVideoPlayback = () => {
			autoplayVideo = !motionPreference.matches;
			if (motionPreference.matches) {
				projectVideos.forEach((video) => video.pause());
			} else {
				projectVideos.forEach((video) => {
					video.play().catch((error) => {
						if (error?.name === 'AbortError') return;
						console.error('Unable to autoplay a project video.', error);
					});
				});
			}
		};
		updateVideoPlayback();
		motionPreference.addEventListener('change', updateVideoPlayback);

		return () => {
			motionPreference.removeEventListener('change', updateVideoPlayback);
			projectVideos.forEach((video) => video.pause());
		};
	});
</script>

<svelte:head>
	<title>Projects – Beit Kultur</title>
</svelte:head>

<div class="projects-page">
	<h1>Our projects</h1>
	<p class="intro">
		Projects that give artists from the global majority space to show their work in music, poetry
		and film.
	</p>

	<ul class="grid projects">
		{#each projects as project}
			<li class="project-card">
				<div class="project-media">
					<video
						class="project-video"
						autoplay={autoplayVideo}
						controls
						muted
						loop
						playsinline
						preload="none"
						style:aspect-ratio={project.videoRatio}
						poster="/images/{project.poster}"
						aria-label="Video for {project.title}"
					>
						<source src="/videos/projects/{project.video}" type="video/mp4" />
						Your browser does not support video playback.
					</video>
				</div>
				<div class="project-copy">
					<p class="muted">{project.year} · {project.artForm}</p>
					<h2>{project.title}</h2>
					<p>{project.description}</p>
				</div>
			</li>
		{/each}
	</ul>

	<p class="end">
		Want to support a project? <a href="/get-involved" class="link">Get involved</a>
	</p>
</div>

<style>
	.projects-page {
		position: relative;
		isolation: isolate;
	}

	.projects {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 3.5rem 1.5rem;
		margin-top: 2.5rem;
	}

	.project-card {
		min-width: 0;
	}

	.project-media {
		overflow: hidden;
		background: var(--chrome);
	}

	.project-video {
		display: block;
		width: 100%;
		background: var(--chrome);
		object-fit: cover;
		transition: transform 300ms ease;
	}

	.project-card:hover .project-video {
		transform: scale(1.025);
	}

	.project-card {
		transition: transform 300ms var(--ease-out);
	}

	.project-card:hover {
		transform: translateY(-4px);
	}

	.project-copy {
		padding-top: 0.9rem;
	}

	.project-copy > :last-child {
		margin-bottom: 0;
	}

	h2 {
		font-size: 1.375rem;
	}

	.muted {
		margin-bottom: 0.35rem;
		font-size: 0.875rem;
		font-weight: 800;
		text-transform: uppercase;
	}

	@media (max-width: 800px) {
		.projects {
			grid-template-columns: 1fr;
			gap: 2.5rem;
		}

		.project-card:hover,
		.project-card:hover .project-video {
			transform: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.project-video,
		.project-card {
			transition: none;
		}

		.project-card:hover,
		.project-card:hover .project-video {
			transform: none;
		}
	}

	.end {
		margin-top: 3rem;
		font-size: 1.25rem;
	}
</style>
