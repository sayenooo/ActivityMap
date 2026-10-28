-- ActivityMap milestone 1. Run as the database owner in a new Supabase project.

-- Apply once. Future schema changes need numbered incremental migrations.

BEGIN;

CREATE SCHEMA activitymap;

SET LOCAL search_path TO activitymap;

REVOKE ALL ON SCHEMA activitymap FROM PUBLIC, anon, authenticated;

CREATE TABLE activitymap.users (
	id VARCHAR(36) NOT NULL, 
	display_name VARCHAR(80) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
);

ALTER TABLE activitymap.users ENABLE ROW LEVEL SECURITY;

CREATE TABLE activitymap.activities (
	id VARCHAR(36) NOT NULL, 
	organizer_id VARCHAR(36) NOT NULL, 
	title VARCHAR(120) NOT NULL, 
	description TEXT NOT NULL, 
	category VARCHAR(40) NOT NULL, 
	location_name VARCHAR(200) NOT NULL, 
	latitude DOUBLE PRECISION NOT NULL, 
	longitude DOUBLE PRECISION NOT NULL, 
	starts_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	ends_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	capacity INTEGER NOT NULL, 
	attendance_mode VARCHAR(16) NOT NULL, 
	check_in_opens_at TIMESTAMP WITH TIME ZONE, 
	check_in_closes_at TIMESTAMP WITH TIME ZONE, 
	status VARCHAR(16) NOT NULL, 
	revision INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT valid_capacity CHECK (capacity BETWEEN 1 AND 10000), 
	CONSTRAINT valid_activity_times CHECK (ends_at > starts_at), 
	CONSTRAINT valid_latitude CHECK (latitude BETWEEN -90 AND 90), 
	CONSTRAINT valid_longitude CHECK (longitude BETWEEN -180 AND 180), 
	CONSTRAINT valid_attendance_mode CHECK (attendance_mode IN ('none', 'manual')), 
	CONSTRAINT valid_status CHECK (status IN ('published', 'cancelled')), 
	CONSTRAINT valid_check_in_window CHECK ((check_in_opens_at IS NULL AND check_in_closes_at IS NULL AND attendance_mode = 'none') OR (check_in_opens_at IS NOT NULL AND check_in_closes_at IS NOT NULL AND attendance_mode = 'manual' AND check_in_opens_at < check_in_closes_at AND check_in_closes_at <= ends_at)), 
	FOREIGN KEY(organizer_id) REFERENCES activitymap.users (id)
);

CREATE INDEX ix_activities_discovery ON activitymap.activities (status, starts_at);

CREATE INDEX ix_activitymap_activities_category ON activitymap.activities (category);

CREATE INDEX ix_activitymap_activities_organizer_id ON activitymap.activities (organizer_id);

ALTER TABLE activitymap.activities ENABLE ROW LEVEL SECURITY;

CREATE TABLE activitymap.participations (
	id VARCHAR(36) NOT NULL, 
	activity_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	membership VARCHAR(16) NOT NULL, 
	joined_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	checked_in_at TIMESTAMP WITH TIME ZONE, 
	check_in_method VARCHAR(16), 
	confirmed_by VARCHAR(36), 
	PRIMARY KEY (id), 
	CONSTRAINT one_participation_per_user UNIQUE (activity_id, user_id), 
	CONSTRAINT valid_membership CHECK (membership IN ('joined', 'left')), 
	CONSTRAINT consistent_confirmation CHECK ((checked_in_at IS NULL AND check_in_method IS NULL AND confirmed_by IS NULL) OR (checked_in_at IS NOT NULL AND check_in_method IS NOT NULL AND check_in_method = 'manual' AND confirmed_by IS NOT NULL AND membership = 'joined')), 
	FOREIGN KEY(activity_id) REFERENCES activitymap.activities (id), 
	FOREIGN KEY(user_id) REFERENCES activitymap.users (id), 
	FOREIGN KEY(confirmed_by) REFERENCES activitymap.users (id)
);

CREATE INDEX ix_activitymap_participations_activity_id ON activitymap.participations (activity_id);

CREATE INDEX ix_activitymap_participations_user_id ON activitymap.participations (user_id);

ALTER TABLE activitymap.participations ENABLE ROW LEVEL SECURITY;

CREATE TABLE activitymap.attendance_audit (
	id VARCHAR(36) NOT NULL, 
	participation_id VARCHAR(36) NOT NULL, 
	actor_id VARCHAR(36) NOT NULL, 
	action VARCHAR(40) NOT NULL, 
	reason VARCHAR(500) NOT NULL, 
	previous_checked_in_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(participation_id) REFERENCES activitymap.participations (id), 
	FOREIGN KEY(actor_id) REFERENCES activitymap.users (id)
);

CREATE INDEX ix_activitymap_attendance_audit_participation_id ON activitymap.attendance_audit (participation_id);

ALTER TABLE activitymap.attendance_audit ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA activitymap FROM PUBLIC, anon, authenticated;

-- No Data API policies in this stage: all data access goes through FastAPI.

-- The server-only SQL connection checks the authenticated user's rights.

COMMIT;
