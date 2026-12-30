CREATE TABLE IF NOT EXISTS volunteer_events (
	id uuid PRIMARY KEY,
	title varchar(160) NOT NULL,
	event_date date NOT NULL,
	location varchar(160) NOT NULL DEFAULT '',
	message varchar(2000) NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS volunteer_event_invitations (
	id uuid PRIMARY KEY,
	event_id uuid NOT NULL REFERENCES volunteer_events (id) ON DELETE CASCADE,
	contact_message_id uuid NOT NULL REFERENCES contact_messages (id) ON DELETE CASCADE,
	token_hash char(64) NOT NULL UNIQUE,
	delivery_status varchar(20) NOT NULL DEFAULT 'pending'
		CHECK (delivery_status IN ('pending', 'sent', 'failed')),
	delivery_error text,
	response varchar(3) CHECK (response IN ('yes', 'no')),
	sent_at timestamptz,
	responded_at timestamptz,
	created_at timestamptz NOT NULL DEFAULT now(),
	UNIQUE (event_id, contact_message_id)
);

CREATE INDEX IF NOT EXISTS volunteer_event_invitations_event_id_idx
	ON volunteer_event_invitations (event_id, delivery_status, response);
