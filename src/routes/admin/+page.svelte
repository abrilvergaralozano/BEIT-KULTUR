<script>
	let { data, form } = $props();
	let activeTab = $state('requests');

	$effect(() => {
		if (form?.eventError || form?.eventResult) activeTab = 'events';
	});

	function formatDate(value) {
		return new Intl.DateTimeFormat('en-GB', {
			dateStyle: 'medium',
			timeStyle: 'short',
			timeZone: 'UTC'
		}).format(new Date(value));
	}

	function formatEventDate(value) {
		return new Intl.DateTimeFormat('en-GB', {
			dateStyle: 'long',
			timeZone: 'UTC'
		}).format(new Date(`${value}T00:00:00Z`));
	}

	function artistReplyLink(message) {
		const subject = 'Thank you for contacting Beit Kultur';
		const body = `Hi ${message.name},\n\nThank you for getting in touch with Beit Kultur and sharing your work with us. We have received your message and will be in touch soon.\n\nBest,\nBeit Kultur`;
		return `mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
	}
</script>

<svelte:head>
	<title>Admin – Beit Kultur</title>
</svelte:head>

<h1>Admin</h1>
<p>Review volunteer requests, invite volunteers to events, and reply to artists.</p>

{#if form?.error}
	<p class="notice notice-error" role="alert">
		<span aria-hidden="true">!</span>
		{form.error}
	</p>
{/if}
{#if form?.success}
	<p class="notice" role="status">{form.success}</p>
{/if}
{#if form?.eventError}
	<p class="notice notice-error" role="alert">{form.eventError}</p>
{/if}
{#if form?.eventResult}
	<p class="notice" role="status">{form.eventResult}</p>
{/if}

<nav class="admin-tabs" aria-label="Admin sections">
	<button class="button button-second" type="button" aria-pressed={activeTab === 'requests'} onclick={() => (activeTab = 'requests')}>
		Volunteer requests ({data.messages.length})
	</button>
	<button class="button button-second" type="button" aria-pressed={activeTab === 'events'} onclick={() => (activeTab = 'events')}>
		Event invitations ({data.volunteerEvents.length})
	</button>
	<button class="button button-second" type="button" aria-pressed={activeTab === 'artists'} onclick={() => (activeTab = 'artists')}>
		Artist inquiries ({data.artistMessages.length})
	</button>
</nav>

{#if activeTab === 'requests'}
	<section aria-labelledby="requests-title">
		<h2 id="requests-title">Volunteer requests</h2>
		<p>Review people who asked to volunteer with Beit Kultur.</p>

		{#if data.messages.length === 0}
			<div class="empty-state">
				<h3>No volunteer requests yet</h3>
				<p>New applications from the volunteer sign-up page will appear here.</p>
			</div>
		{:else}
			<div class="requests">
				{#each data.messages as message (message.id)}
					<article class="request">
						<div class="request-heading">
							<div>
								<h3>{message.name}</h3>
								<a href={`mailto:${message.email}`}>{message.email}</a>
							</div>
							<div class="status">
								<span>{message.status}</span>
								<time datetime={new Date(message.created_at).toISOString()}>
									{formatDate(message.created_at)} UTC
								</time>
							</div>
						</div>

						<p class="message">{message.body}</p>

						{#if message.status === 'pending'}
							<div class="actions">
								<form method="POST" action="?/approve">
									<input type="hidden" name="messageId" value={message.id} />
									<button type="submit" class="button button-dark">Approve</button>
								</form>
								<form method="POST" action="?/reject">
									<input type="hidden" name="messageId" value={message.id} />
									<button type="submit" class="button button-second">Reject</button>
								</form>
							</div>
						{:else if message.status === 'approved' && message.volunteer_user_id}
							<p class="account-created">
								Login created for <strong>{message.volunteer_username}</strong>.
							</p>
						{:else if message.status === 'approved'}
							<form class="create-account" method="POST" action="?/createVolunteer">
								<h3>Create volunteer login</h3>
								<input type="hidden" name="messageId" value={message.id} />

								<label for={`username-${message.id}`}>Username (required)</label>
								<input
									id={`username-${message.id}`}
									name="username"
									type="text"
									autocomplete="off"
									minlength="3"
									maxlength="40"
									pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,39}"
									value={form?.messageId === message.id ? form.username : ''}
									required
								/>

								<label for={`password-${message.id}`}>Temporary password (required)</label>
								<input
									id={`password-${message.id}`}
									name="password"
									type="password"
									autocomplete="new-password"
									minlength="12"
									maxlength="72"
									required
								/>
								<p class="hint">Use at least 12 characters. The password is saved as a secure hash.</p>

								<button type="submit" class="button button-dark">Create login</button>
							</form>
						{/if}
					</article>
				{/each}
			</div>
		{/if}
	</section>
{:else if activeTab === 'events'}
	<section aria-labelledby="events-title">
		<h2 id="events-title">Invite volunteers to an event</h2>
		<p>Send an email to every approved volunteer. Each email has private Yes and No reply links.</p>

		{#if !data.emailConfigured}
			<p class="setup-note">
				Email is not set up yet. Add RESEND_API_KEY and RESEND_FROM_EMAIL to your environment before sending.
			</p>
		{/if}

		<form class="event-form" method="POST" action="?/createEvent">
			<label for="event-title">Event name (required)</label>
			<input
				id="event-title"
				name="title"
				type="text"
				maxlength="160"
				value={form?.eventForm?.title ?? ''}
				required
			/>

			<label for="event-date">Event date (required)</label>
			<input
				id="event-date"
				name="eventDate"
				type="date"
				value={form?.eventForm?.eventDate ?? ''}
				required
			/>

			<label for="event-location">Location</label>
			<input
				id="event-location"
				name="location"
				type="text"
				maxlength="160"
				value={form?.eventForm?.location ?? ''}
			/>

			<label for="event-message">Message for volunteers (required)</label>
			<textarea
				id="event-message"
				name="message"
				maxlength="2000"
				required>{form?.eventForm?.message ?? ''}</textarea>

			<button class="button button-dark" type="submit" disabled={!data.emailConfigured}>
				Send invitations
			</button>
		</form>

		<h2 class="event-list-title">Sent event invitations</h2>
		{#if data.volunteerEvents.length === 0}
			<div class="empty-state">
				<h3>No event invitations yet</h3>
				<p>When you create an event invitation, delivery and Yes/No replies will appear here.</p>
			</div>
		{:else}
			<div class="requests">
				{#each data.volunteerEvents as event (event.id)}
					<article class="request event-card">
						<h3>{event.title}</h3>
						<p class="event-details">
							{formatEventDate(event.event_date)}
							{#if event.location} · {event.location}{/if}
						</p>
						<p class="message">{event.message}</p>
						<p class="response-summary">
							<strong>{event.invitations.filter((invite) => invite.delivery_status === 'sent').length}</strong> sent ·
							<strong>{event.invitations.filter((invite) => invite.response === 'yes').length}</strong> yes ·
							<strong>{event.invitations.filter((invite) => invite.response === 'no').length}</strong> no ·
							<strong>{event.invitations.filter((invite) => invite.delivery_status === 'sent' && !invite.response).length}</strong> waiting ·
							<strong>{event.invitations.filter((invite) => invite.delivery_status === 'failed').length}</strong> failed
						</p>

						{#if event.invitations.some((invite) => invite.delivery_status === 'failed')}
							<form method="POST" action="?/retryEventInvitations">
								<input type="hidden" name="eventId" value={event.id} />
								<button type="submit" class="button button-second">Retry failed emails</button>
							</form>
						{/if}

						<ul class="invitees">
							{#each event.invitations as invite (invite.id)}
								<li>
									<span>{invite.name} — {invite.email}</span>
									<span class="invite-status">
										{#if invite.delivery_status === 'failed'}
											Email failed: {invite.delivery_error}
										{:else if invite.delivery_status === 'pending'}
											Email pending
										{:else if invite.response}
											Replied {invite.response}
										{:else}
											Waiting for reply
										{/if}
									</span>
								</li>
							{/each}
						</ul>
					</article>
				{/each}
			</div>
		{/if}
	</section>
{:else}
	<section aria-labelledby="artists-title">
		<h2 id="artists-title">Artist inquiries</h2>
		<p>Messages from artists who want to share their work with Beit Kultur.</p>

		{#if data.artistMessages.length === 0}
			<p>No artist messages yet.</p>
		{:else}
			<div class="requests">
				{#each data.artistMessages as message (message.id)}
					<article class="request">
						<div class="request-heading">
							<div>
								<h3>{message.name}</h3>
								<a href={`mailto:${message.email}`}>{message.email}</a>
							</div>
							<div class="status">
								{#if message.artist_replied_at}
									<span>Replied</span>
									<time datetime={new Date(message.artist_replied_at).toISOString()}>
										{formatDate(message.artist_replied_at)} UTC
									</time>
								{:else}
									<span>Not replied</span>
									<time datetime={new Date(message.created_at).toISOString()}>
										Received {formatDate(message.created_at)} UTC
									</time>
								{/if}
							</div>
						</div>
						<p class="message">{message.body}</p>
						<div class="actions">
							<a class="button button-dark" href={artistReplyLink(message)}>Reply by email</a>
							{#if !message.artist_replied_at}
								<form method="POST" action="?/markArtistReplied">
									<input type="hidden" name="messageId" value={message.id} />
									<button type="submit" class="button button-second">Mark as replied</button>
								</form>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{/if}
	</section>
{/if}

<style>
	.admin-tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin: 2rem 0;
	}

	.admin-tabs .button {
		min-height: 44px;
	}

	.setup-note {
		padding: 1rem;
		background: var(--box);
		border-left: 4px solid var(--text);
	}

	.event-form {
		max-width: 42rem;
		margin-bottom: 3rem;
	}

	.event-list-title {
		margin-top: 2rem;
	}

	.event-details,
	.response-summary {
		margin-bottom: 0.75rem;
	}

	.invitees {
		display: grid;
		gap: 0.75rem;
		margin: 1.5rem 0 0;
		padding: 1.25rem 0 0;
		border-top: 1px solid var(--card-border);
		list-style: none;
	}

	.invitees li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}

	.invite-status,
	.event-details {
		color: var(--muted);
		font-size: 0.95rem;
	}

	.requests {
		display: grid;
		gap: 1.25rem;
	}

	.notice-error {
		display: flex;
		gap: 0.5rem;
		align-items: flex-start;
	}

	.request,
	.empty-state {
		padding: clamp(1.25rem, 3vw, 2rem);
		border: 1px solid var(--card-border);
		background: var(--card);
	}

	.event-card form {
		margin: 1rem 0;
	}

	.event-card form button {
		min-height: 44px;
	}

	.request-heading {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
	}

	.request-heading h3 {
		margin-bottom: 0.25rem;
	}

	.status {
		display: grid;
		gap: 0.25rem;
		text-align: right;
		text-transform: capitalize;
	}

	.status time,
	.hint {
		color: var(--muted);
		font-size: 0.9rem;
	}

	.message {
		margin-top: 1.5rem;
		white-space: pre-wrap;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.actions form,
	.create-account {
		margin: 0;
	}

	.actions a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		text-decoration: none;
	}

	.create-account {
		max-width: 32rem;
		margin-top: 1.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--card-border);
	}

	.create-account h3 {
		margin-bottom: 0.75rem;
	}

	.create-account .hint {
		margin: 0 0 1rem;
	}

	.account-created {
		margin-top: 1.5rem;
	}

	@media (max-width: 600px) {
		.request-heading {
			flex-direction: column;
		}

		.status {
			text-align: left;
		}

		.invitees li {
			flex-direction: column;
		}
	}
</style>
