import { error, fail, redirect } from '@sveltejs/kit';
import { getSessionUser } from '#lib/server/auth.js';
import {
	createVolunteerAccount,
	getArtistMessages,
	getVolunteerMessages,
	markArtistMessageReplied,
	updateVolunteerMessageStatus
} from '#lib/server/contact-messages.js';
import { isDatabaseConfigured } from '#lib/server/db.js';
import {
	createVolunteerEvent,
	getVolunteerEvents,
	isEmailConfigured,
	retryFailedVolunteerInvitations
} from '#lib/server/volunteer-events.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/;

async function requireAdmin(cookies) {
	const user = await getSessionUser(cookies);
	return user?.role === 'admin' ? user : null;
}

export async function load({ cookies }) {
	if (!isDatabaseConfigured()) {
		error(503, 'Connect Neon before opening the admin page.');
	}

	const user = await getSessionUser(cookies);
	if (!user) redirect(303, '/login');
	if (user.role !== 'admin') error(403, 'Only admins can review volunteer requests.');

	const [messages, artistMessages, volunteerEvents] = await Promise.all([
		getVolunteerMessages(),
		getArtistMessages(),
		getVolunteerEvents()
	]);

	return { messages, artistMessages, volunteerEvents, emailConfigured: isEmailConfigured() };
}

export const actions = {
	markArtistReplied: async ({ request, cookies }) => {
		if (!await requireAdmin(cookies)) {
			return fail(401, { error: 'Sign in as an admin to update artist inquiries.' });
		}

		const formData = await request.formData();
		const messageId = String(formData.get('messageId') ?? '');
		if (!UUID_PATTERN.test(messageId)) {
			return fail(400, { error: 'Choose a valid artist inquiry.' });
		}

		const updated = await markArtistMessageReplied(messageId);
		if (!updated) {
			return fail(409, { error: 'This inquiry was already marked as replied.' });
		}

		return { success: 'Artist inquiry marked as replied.' };
	},

	approve: async ({ request, cookies }) => {
		if (!await requireAdmin(cookies)) {
			return fail(401, { error: 'Sign in as an admin to review volunteer requests.' });
		}

		const formData = await request.formData();
		const messageId = String(formData.get('messageId') ?? '');
		if (!UUID_PATTERN.test(messageId)) {
			return fail(400, { error: 'Choose a valid volunteer request.' });
		}

		const updated = await updateVolunteerMessageStatus(messageId, 'approved');
		if (!updated) {
			return fail(409, { error: 'This request has already been reviewed.' });
		}

		return { success: 'Request approved. You can now create the volunteer login.' };
	},

	reject: async ({ request, cookies }) => {
		if (!await requireAdmin(cookies)) {
			return fail(401, { error: 'Sign in as an admin to review volunteer requests.' });
		}

		const formData = await request.formData();
		const messageId = String(formData.get('messageId') ?? '');
		if (!UUID_PATTERN.test(messageId)) {
			return fail(400, { error: 'Choose a valid volunteer request.' });
		}

		const updated = await updateVolunteerMessageStatus(messageId, 'rejected');
		if (!updated) {
			return fail(409, { error: 'This request has already been reviewed.' });
		}

		return { success: 'Request rejected.' };
	},

	createVolunteer: async ({ request, cookies }) => {
		if (!await requireAdmin(cookies)) {
			return fail(401, { error: 'Sign in as an admin to create volunteer logins.' });
		}

		const formData = await request.formData();
		const messageId = String(formData.get('messageId') ?? '');
		const username = String(formData.get('username') ?? '').trim().toLowerCase();
		const password = String(formData.get('password') ?? '');

		if (!UUID_PATTERN.test(messageId)) {
			return fail(400, { error: 'Choose a valid volunteer request.' });
		}
		if (!USERNAME_PATTERN.test(username)) {
			return fail(400, {
				error: 'Choose a username with 3–40 letters, numbers, dots, underscores or hyphens.',
				messageId,
				username
			});
		}
		if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
			return fail(400, {
				error: 'Use a password with at least 12 characters and no more than 72 bytes.',
				messageId,
				username
			});
		}

		const result = await createVolunteerAccount({ messageId, username, password });
		if (!result.created) {
			return fail(409, {
				error:
					result.reason === 'username-taken'
						? 'That username is already in use. Choose another.'
						: 'This request is no longer approved or already has a login.',
				messageId,
				username
			});
		}

		return { success: `Volunteer login created for ${result.username}.` };
	},

	createEvent: async ({ request, cookies, url }) => {
		if (!await requireAdmin(cookies)) {
			return fail(401, { error: 'Sign in as an admin to contact volunteers.' });
		}
		if (!isEmailConfigured()) {
			return fail(503, {
				eventError: 'Add RESEND_API_KEY and RESEND_FROM_EMAIL to the environment before sending invitations.'
			});
		}

		const formData = await request.formData();
		const values = {
			title: String(formData.get('title') ?? '').trim(),
			eventDate: String(formData.get('eventDate') ?? ''),
			location: String(formData.get('location') ?? '').trim(),
			message: String(formData.get('message') ?? '').trim()
		};
		const validDate =
			/^\d{4}-\d{2}-\d{2}$/.test(values.eventDate) &&
			!Number.isNaN(Date.parse(`${values.eventDate}T00:00:00Z`)) &&
			new Date(`${values.eventDate}T00:00:00Z`).toISOString().slice(0, 10) === values.eventDate;

		if (
			!values.title ||
			values.title.length > 160 ||
			!validDate ||
			values.location.length > 160 ||
			!values.message ||
			values.message.length > 2000
		) {
			return fail(400, {
				eventError: 'Enter an event name, a valid date, and a message. Keep the name to 160 characters and the message to 2,000.',
				eventForm: values
			});
		}

		const result = await createVolunteerEvent({
			title: values.title,
			eventDate: values.eventDate,
			location: values.location,
			message: values.message,
			origin: url.origin
		});
		if (!result.created) {
			return fail(400, {
				eventError: 'Approve at least one volunteer request before sending an event invitation.',
				eventForm: values
			});
		}

		return {
			eventResult: `Created “${values.title}” and sent ${result.sent} of ${result.total} invitations.${result.failed ? ` ${result.failed} failed; use Retry failed emails below.` : ''}`
		};
	},

	retryEventInvitations: async ({ request, cookies, url }) => {
		if (!await requireAdmin(cookies)) {
			return fail(401, { error: 'Sign in as an admin to retry volunteer invitations.' });
		}
		if (!isEmailConfigured()) {
			return fail(503, {
				eventError: 'Add RESEND_API_KEY and RESEND_FROM_EMAIL to the environment before sending invitations.'
			});
		}

		const formData = await request.formData();
		const eventId = String(formData.get('eventId') ?? '');
		if (!UUID_PATTERN.test(eventId)) {
			return fail(400, { eventError: 'Choose a valid event.' });
		}

		const result = await retryFailedVolunteerInvitations(eventId, url.origin);
		return {
			eventResult: `Retried ${result.total} failed email${result.total === 1 ? '' : 's'}: ${result.sent} sent, ${result.failed} still failed.`
		};
	}
};
