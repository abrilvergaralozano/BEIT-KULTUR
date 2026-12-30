import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { RESEND_API_KEY, RESEND_FROM_EMAIL } from '$app/env/private';
import { getApprovedVolunteers } from '#lib/server/contact-messages.js';
import { getSql } from '#lib/server/db.js';

function hashToken(token) {
	return createHash('sha256').update(token).digest('hex');
}

function escapeHtml(value) {
	return value.replace(/[&<>"']/g, (character) => {
		const entities = {
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;'
		};
		return entities[character];
	});
}

function invitationEmail({ event, volunteer, token, origin }) {
	const yesUrl = new URL(`/volunteer-rsvp/${token}?answer=yes`, origin).href;
	const noUrl = new URL(`/volunteer-rsvp/${token}?answer=no`, origin).href;
	const location = event.location ? `\nLocation: ${event.location}` : '';
	const message = event.message ? `\n\n${event.message}` : '';
	const subject = `Can you volunteer at ${event.title}?`;
	const text = [
		`Hi ${volunteer.name},`,
		'',
		`We would love to have your help at ${event.title}.`,
		`Date: ${event.event_date}${location}`,
		message,
		'',
		`Yes, I can join: ${yesUrl}`,
		`No, I cannot join: ${noUrl}`,
		'',
		'Thank you,',
		'Beit Kultur'
	].join('\n');
	const safeName = escapeHtml(volunteer.name);
	const safeTitle = escapeHtml(event.title);
	const safeDate = escapeHtml(event.event_date);
	const safeLocation = escapeHtml(event.location);
	const safeMessage = escapeHtml(event.message).replace(/\r?\n/g, '<br>');
	const locationHtml = event.location ? `<p><strong>Location:</strong> ${safeLocation}</p>` : '';
	const messageHtml = event.message ? `<p>${safeMessage}</p>` : '';

	return {
		subject,
		text,
		html: `<p>Hi ${safeName},</p><p>We would love to have your help at <strong>${safeTitle}</strong>.</p><p><strong>Date:</strong> ${safeDate}</p>${locationHtml}${messageHtml}<p><a href="${yesUrl}">Yes, I can join</a></p><p><a href="${noUrl}">No, I cannot join</a></p><p>Thank you,<br>Beit Kultur</p>`
	};
}

async function deliverInvitation({ invitationId, event, volunteer, token, origin }) {
	const sql = getSql();
	const content = invitationEmail({ event, volunteer, token, origin });
	let response;

	try {
		response = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${RESEND_API_KEY}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				from: RESEND_FROM_EMAIL,
				to: [volunteer.email],
				subject: content.subject,
				text: content.text,
				html: content.html
			})
		});
	} catch (cause) {
		const detail = cause instanceof Error ? cause.message : 'Network request failed.';
		await sql`
			UPDATE volunteer_event_invitations
			SET delivery_status = 'failed', delivery_error = ${detail}
			WHERE id = ${invitationId}
		`;
		return false;
	}

	const responseText = await response.text();
	let responseBody = {};
	try {
		responseBody = responseText ? JSON.parse(responseText) : {};
	} catch {
		responseBody = {};
	}

	if (!response.ok) {
		const detail =
			responseBody &&
			typeof responseBody === 'object' &&
			typeof responseBody.message === 'string'
				? responseBody.message
				: `Email provider returned HTTP ${response.status}.`;
		await sql`
			UPDATE volunteer_event_invitations
			SET delivery_status = 'failed', delivery_error = ${detail}
			WHERE id = ${invitationId}
		`;
		return false;
	}

	await sql`
		UPDATE volunteer_event_invitations
		SET delivery_status = 'sent', delivery_error = NULL, sent_at = now()
		WHERE id = ${invitationId}
	`;
	return true;
}

export function isEmailConfigured() {
	return Boolean(RESEND_API_KEY && RESEND_FROM_EMAIL);
}

export async function getVolunteerEvents() {
	const sql = getSql();
	const [events, invitations] = await Promise.all([
		sql`
			SELECT id, title, event_date, location, message, created_at
			FROM volunteer_events
			ORDER BY event_date DESC, created_at DESC
		`,
		sql`
			SELECT
				invitations.id,
				invitations.event_id,
				invitations.delivery_status,
				invitations.delivery_error,
				invitations.response,
				invitations.sent_at,
				invitations.responded_at,
				messages.name,
				messages.email
			FROM volunteer_event_invitations AS invitations
			JOIN contact_messages AS messages ON messages.id = invitations.contact_message_id
			ORDER BY messages.name
		`
	]);

	return events.map((event) => ({
		...event,
		invitations: invitations.filter((invitation) => invitation.event_id === event.id)
	}));
}

export async function createVolunteerEvent({ title, eventDate, location, message, origin }) {
	const volunteers = await getApprovedVolunteers();
	if (volunteers.length === 0) {
		return { created: false, reason: 'no-approved-volunteers' };
	}

	const sql = getSql();
	const eventId = randomUUID();
	const rows = await sql`
		INSERT INTO volunteer_events (id, title, event_date, location, message)
		VALUES (${eventId}, ${title}, ${eventDate}, ${location}, ${message})
		RETURNING id, title, event_date, location, message
	`;
	const event = rows[0];
	let sent = 0;

	for (const volunteer of volunteers) {
		const invitationId = randomUUID();
		const token = randomBytes(32).toString('base64url');
		await sql`
			INSERT INTO volunteer_event_invitations (
				id, event_id, contact_message_id, token_hash
			)
			VALUES (${invitationId}, ${eventId}, ${volunteer.id}, ${hashToken(token)})
		`;
		if (await deliverInvitation({ invitationId, event, volunteer, token, origin })) sent += 1;
	}

	return {
		created: true,
		eventId,
		total: volunteers.length,
		sent,
		failed: volunteers.length - sent
	};
}

export async function retryFailedVolunteerInvitations(eventId, origin) {
	const sql = getSql();
	const rows = await sql`
		SELECT
			events.id AS event_id,
			events.title,
			events.event_date,
			events.location,
			events.message,
			invitations.id AS invitation_id,
			messages.name,
			messages.email
		FROM volunteer_event_invitations AS invitations
		JOIN volunteer_events AS events ON events.id = invitations.event_id
		JOIN contact_messages AS messages ON messages.id = invitations.contact_message_id
		WHERE invitations.event_id = ${eventId}
			AND invitations.delivery_status = 'failed'
		ORDER BY messages.name
	`;
	let sent = 0;

	for (const row of rows) {
		const token = randomBytes(32).toString('base64url');
		await sql`
			UPDATE volunteer_event_invitations
			SET token_hash = ${hashToken(token)}, delivery_status = 'pending', delivery_error = NULL
			WHERE id = ${row.invitation_id}
		`;
		const delivered = await deliverInvitation({
			invitationId: row.invitation_id,
			event: row,
			volunteer: row,
			token,
			origin
		});
		if (delivered) sent += 1;
	}

	return { total: rows.length, sent, failed: rows.length - sent };
}

export async function getVolunteerInvitation(token) {
	const sql = getSql();
	const rows = await sql`
		SELECT
			invitations.id,
			invitations.delivery_status,
			invitations.response,
			events.title,
			events.event_date,
			events.location
		FROM volunteer_event_invitations AS invitations
		JOIN volunteer_events AS events ON events.id = invitations.event_id
		WHERE invitations.token_hash = ${hashToken(token)}
			AND invitations.delivery_status = 'sent'
		LIMIT 1
	`;
	return rows[0] ?? null;
}

export async function recordVolunteerEventResponse(token, response) {
	if (response !== 'yes' && response !== 'no') {
		throw new Error('Cannot save an unknown volunteer event response.');
	}

	const sql = getSql();
	const rows = await sql`
		UPDATE volunteer_event_invitations
		SET response = ${response}, responded_at = now()
		WHERE token_hash = ${hashToken(token)}
			AND delivery_status = 'sent'
		RETURNING id
	`;
	return rows.length > 0;
}
