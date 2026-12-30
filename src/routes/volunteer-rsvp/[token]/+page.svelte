<script>
	let { data, form } = $props();

	function formatEventDate(value) {
		return new Intl.DateTimeFormat('en-GB', {
			dateStyle: 'long',
			timeZone: 'UTC'
		}).format(new Date(`${value}T00:00:00Z`));
	}
</script>

<svelte:head>
	<title>Volunteer event reply – Beit Kultur</title>
</svelte:head>

<section class="rsvp">
	<h1>Volunteer invitation</h1>

	{#if form?.error}
		<p class="notice notice-error" role="alert">{form.error}</p>
	{/if}
	{#if form?.success}
		<p class="notice" role="status">Thank you. Your reply has been saved.</p>
	{/if}

	<h2>{data.invitation.title}</h2>
	<p><strong>Date:</strong> {formatEventDate(data.invitation.event_date)}</p>
	{#if data.invitation.location}
		<p><strong>Location:</strong> {data.invitation.location}</p>
	{/if}

	{#if data.selectedAnswer && !data.invitation.response && !form?.success}
		<p>You selected <strong>{data.selectedAnswer.toUpperCase()}</strong>. Confirm your reply below.</p>
		<form method="POST">
			<input type="hidden" name="answer" value={data.selectedAnswer} />
			<button class="button button-dark" type="submit">
				Confirm {data.selectedAnswer}
			</button>
		</form>
	{:else if data.invitation.response && !form?.success}
		<p role="status">Your current reply is <strong>{data.invitation.response.toUpperCase()}</strong>.</p>
		<p>You can change your reply below.</p>
	{:else if !form?.success}
		<p>Can you join us as a volunteer? Choose Yes or No.</p>
	{/if}

	{#if !data.selectedAnswer || data.invitation.response || form?.success}
		<form method="POST">
			<button class="button button-dark" type="submit" name="answer" value="yes">
				Yes, I can join
			</button>
			<button class="button button-second" type="submit" name="answer" value="no">
				No, I cannot join
			</button>
		</form>
	{/if}
</section>

<style>
	.rsvp {
		max-width: 42rem;
		margin-inline: auto;
		padding: clamp(1.25rem, 3vw, 2rem);
		background: var(--card);
		border: 1px solid var(--card-border);
	}

	.rsvp h1 {
		font-size: clamp(2.5rem, 8vw, 3.5rem);
	}

	.rsvp h2 {
		margin-top: 1.5rem;
	}

	form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1.5rem;
	}

	button {
		min-height: 44px;
	}
</style>
