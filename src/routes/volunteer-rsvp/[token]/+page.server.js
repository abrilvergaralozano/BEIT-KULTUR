import { error, fail } from '@sveltejs/kit';
import {
	getVolunteerInvitation,
	recordVolunteerEventResponse
} from '#lib/server/volunteer-events.js';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export async function load({ params, url }) {
	if (!TOKEN_PATTERN.test(params.token)) error(404, 'This volunteer invitation is not valid.');

	const invitation = await getVolunteerInvitation(params.token);
	if (!invitation) error(404, 'This volunteer invitation is not valid or has not been sent.');

	const answer = url.searchParams.get('answer');
	return {
		invitation,
		selectedAnswer: answer === 'yes' || answer === 'no' ? answer : ''
	};
}

export const actions = {
	default: async ({ request, params }) => {
		if (!TOKEN_PATTERN.test(params.token)) {
			return fail(404, { error: 'This volunteer invitation is not valid.' });
		}

		const formData = await request.formData();
		const answer = String(formData.get('answer') ?? '');
		if (answer !== 'yes' && answer !== 'no') {
			return fail(400, { error: 'Choose Yes or No before sending your reply.' });
		}

		const updated = await recordVolunteerEventResponse(params.token, answer);
		if (!updated) {
			return fail(404, { error: 'This volunteer invitation is not valid or has not been sent.' });
		}

		return { success: true };
	}
};
