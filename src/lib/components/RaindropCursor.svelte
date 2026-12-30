<script>
	import { onMount } from 'svelte';

	let cursor;
	let shape;
	let ring;
	let enabled = $state(false);
	let state = $state('rest');
	let label = $state('');

	onMount(() => {
		const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		let frame;
		let targetX = -100;
		let targetY = -100;
		let currentX = -100;
		let currentY = -100;
		let previousX = targetX;
		let previousY = targetY;
		let idleTimer;

		function enableCursor() {
			enabled = !reduceMotion.matches && finePointer.matches;
			document.documentElement.classList.toggle('raindrop-cursor-active', enabled);
		}

		function setState(nextState, nextLabel = '') {
			state = nextState;
			label = nextLabel;
		}

		function inspectTarget(target) {
			if (!(target instanceof Element)) {
				setState('rest');
				return;
			}

			const picture = target.closest('img, video, picture, .work-media, .event-media, .project-media');
			if (picture) {
				setState('picture', 'Open');
				return;
			}

			const link = target.closest('a, button, summary, [role="button"]');
			if (link) {
				setState('link');
				return;
			}

			setState('rest');
		}

		function animate() {
			if (!cursor || !shape) return;
			currentX += (targetX - currentX) * 0.28;
			currentY += (targetY - currentY) * 0.28;

			const velocityX = currentX - previousX;
			const velocityY = currentY - previousY;
			const speed = Math.min(Math.hypot(velocityX, velocityY), 18);
			const angle = Math.atan2(velocityY, velocityX) * (180 / Math.PI) + 90;
			const stretch = state === 'rest' ? 1 + speed * 0.018 : 1;

			cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
			shape.style.setProperty('--stretch', stretch);
			shape.style.setProperty('--angle', `${angle}deg`);

			previousX = currentX;
			previousY = currentY;
			frame = requestAnimationFrame(animate);
		}

		function handleMove(event) {
			if (!enabled) return;
			targetX = event.clientX;
			targetY = event.clientY;
			inspectTarget(event.target);

			clearTimeout(idleTimer);
			cursor?.classList.remove('is-resting');
			idleTimer = setTimeout(() => {
				if (state === 'rest') cursor?.classList.add('is-resting');
			}, 220);
		}

		function handleDown() {
			if (!enabled || !cursor || !ring) return;
			cursor.classList.remove('is-clicking');
			void cursor.offsetWidth;
			cursor.classList.add('is-clicking');
			ring.style.left = `${targetX}px`;
			ring.style.top = `${targetY}px`;
		}

		function handleUp() {
			cursor?.classList.remove('is-clicking');
		}

		function handleLeave() {
			cursor?.classList.add('is-hidden');
		}

		function handleEnter() {
			cursor?.classList.remove('is-hidden');
		}

		enableCursor();
		requestAnimationFrame(() => {
			if (enabled && cursor && shape) animate();
		});
		window.addEventListener('mousemove', handleMove, { passive: true });
		window.addEventListener('mousedown', handleDown);
		window.addEventListener('mouseup', handleUp);
		window.addEventListener('mouseleave', handleLeave);
		window.addEventListener('mouseenter', handleEnter);
		finePointer.addEventListener('change', enableCursor);
		reduceMotion.addEventListener('change', enableCursor);

		return () => {
			cancelAnimationFrame(frame);
			clearTimeout(idleTimer);
			window.removeEventListener('mousemove', handleMove);
			window.removeEventListener('mousedown', handleDown);
			window.removeEventListener('mouseup', handleUp);
			window.removeEventListener('mouseleave', handleLeave);
			window.removeEventListener('mouseenter', handleEnter);
			finePointer.removeEventListener('change', enableCursor);
			reduceMotion.removeEventListener('change', enableCursor);
			document.documentElement.classList.remove('raindrop-cursor-active');
		};
	});
</script>

{#if enabled}
	<div class="raindrop-cursor" bind:this={cursor} aria-hidden="true" data-state={state}>
		<div class="raindrop-shape" bind:this={shape}>
			{#if label}<span>{label}</span>{/if}
		</div>
	</div>
	<div class="raindrop-ring" bind:this={ring} aria-hidden="true"></div>
{/if}

<style>
	.raindrop-cursor {
		position: fixed;
		left: 0;
		top: 0;
		z-index: 9999;
		width: 0;
		height: 0;
		pointer-events: none;
		mix-blend-mode: difference;
	}

	.raindrop-shape {
		--stretch: 1;
		--angle: 0deg;
		position: absolute;
		left: 0;
		top: 0;
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border: 1.5px solid #fff;
		border-radius: 70% 70% 58% 58%;
		background: #fff;
		transform: translate(-50%, -50%) rotate(var(--angle)) scaleY(var(--stretch));
		transform-origin: 50% 100%;
		transition:
			width 220ms cubic-bezier(0.22, 1, 0.36, 1),
			height 220ms cubic-bezier(0.22, 1, 0.36, 1),
			border-radius 220ms cubic-bezier(0.22, 1, 0.36, 1),
			background 220ms ease;
	}

	.raindrop-shape span {
		font-family: 'Altone', 'TeX Gyre Adventor', sans-serif;
		font-size: 0.75rem;
		font-weight: 400;
		line-height: 1;
		color: #fff;
		text-transform: uppercase;
		transform: rotate(calc(-1 * var(--angle)));
	}

	.raindrop-cursor[data-state='link'] .raindrop-shape {
		width: 54px;
		height: 54px;
		border-radius: 58% 42% 55% 45%;
		animation: wobble 900ms cubic-bezier(0.22, 1, 0.36, 1) infinite;
	}

	.raindrop-cursor[data-state='picture'] .raindrop-shape {
		width: 84px;
		height: 84px;
		border-radius: 50%;
	}

	.raindrop-cursor.is-resting[data-state='rest'] .raindrop-shape {
		animation: gather-and-fall 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
	}

	.raindrop-cursor.is-clicking .raindrop-shape {
		animation: splash 420ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.raindrop-cursor.is-hidden {
		opacity: 0;
	}

	.raindrop-ring {
		position: fixed;
		left: 0;
		top: 0;
		z-index: 9998;
		width: 20px;
		height: 20px;
		border: 1px solid #fff;
		border-radius: 50%;
		pointer-events: none;
		mix-blend-mode: difference;
		opacity: 0;
		transform: translate(-50%, -50%) scale(0.4);
	}

	.raindrop-cursor.is-clicking + .raindrop-ring {
		animation: ring-splash 520ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes gather-and-fall {
		0%, 100% { height: 18px; transform: translate(-50%, -50%) rotate(var(--angle)) scaleY(1); }
		35% { height: 26px; width: 13px; transform: translate(-50%, -58%) rotate(var(--angle)) scaleY(1.08); }
		65% { height: 13px; width: 20px; transform: translate(-50%, -30%) rotate(var(--angle)) scaleY(0.72); }
	}

	@keyframes wobble {
		0%, 100% { border-radius: 58% 42% 55% 45%; }
		35% { border-radius: 42% 58% 45% 55%; }
		70% { border-radius: 52% 48% 62% 38%; }
	}

	@keyframes splash {
		0% { transform: translate(-50%, -50%) rotate(var(--angle)) scale(1); }
		45% { transform: translate(-50%, -50%) rotate(var(--angle)) scale(1.45, 0.55); }
		100% { transform: translate(-50%, -50%) rotate(var(--angle)) scale(1); }
	}

	@keyframes ring-splash {
		0% { opacity: 1; transform: translate(-50%, -50%) scale(0.4); }
		100% { opacity: 0; transform: translate(-50%, -50%) scale(4); }
	}
</style>
