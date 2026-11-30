-- Private application schema. Browser roles have no table access.
CREATE SCHEMA neurotech;
REVOKE ALL ON SCHEMA neurotech FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA neurotech REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA neurotech REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

CREATE TABLE neurotech.auth_user (
 id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
 email_verified integer NOT NULL DEFAULT 0, image text, created_at bigint NOT NULL, updated_at bigint NOT NULL
);
CREATE TABLE neurotech.student_profile (
 user_id text PRIMARY KEY REFERENCES neurotech.auth_user(id) ON DELETE CASCADE,
 phone text NOT NULL DEFAULT '', college text NOT NULL DEFAULT '', updated_at bigint NOT NULL
);
CREATE TABLE neurotech.student_enrolment (
 id text PRIMARY KEY, user_id text NOT NULL REFERENCES neurotech.auth_user(id) ON DELETE CASCADE,
 program text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','declined','revoked','withdrawn')),
 message text NOT NULL DEFAULT '', created_at bigint NOT NULL, updated_at bigint NOT NULL,
 UNIQUE(user_id, program)
);
CREATE TABLE neurotech.learning_resource (
 id text PRIMARY KEY, program text NOT NULL, title text NOT NULL, kind text NOT NULL, url text NOT NULL,
 published integer NOT NULL DEFAULT 1 CHECK(published IN (0,1)), created_at bigint NOT NULL
);
CREATE TABLE neurotech.enquiries (
 id text PRIMARY KEY, kind text NOT NULL, name text NOT NULL, phone text NOT NULL,
 email text NOT NULL, program text NOT NULL, payload text NOT NULL, fingerprint text NOT NULL UNIQUE,
 created_at bigint NOT NULL, notification_status text NOT NULL, follow_up_status text NOT NULL DEFAULT 'new',
 staff_notes text NOT NULL DEFAULT '', revision integer NOT NULL DEFAULT 0, updated_by text, updated_at bigint
);
CREATE TABLE neurotech.enquiry_rate_limits (key text PRIMARY KEY, count integer NOT NULL, expires_at bigint NOT NULL);
CREATE TABLE neurotech.local_auth_mail (id text PRIMARY KEY, recipient text NOT NULL, subject text NOT NULL, body text NOT NULL, created_at bigint NOT NULL);
CREATE TABLE neurotech.enrolment_mail (
 id text PRIMARY KEY, enrolment_id text NOT NULL, program text NOT NULL, event text NOT NULL,
 student_name text NOT NULL, student_email text NOT NULL, payload text, status text NOT NULL DEFAULT 'pending',
 attempts integer NOT NULL DEFAULT 0, first_attempt_at bigint, last_attempt_at bigint, created_at bigint NOT NULL
);
CREATE INDEX enrolment_status_date ON neurotech.student_enrolment(status, created_at DESC);
CREATE INDEX enquiries_status_date ON neurotech.enquiries(follow_up_status, created_at DESC);
CREATE INDEX outbox_enrolment ON neurotech.enrolment_mail(enrolment_id, status);

CREATE FUNCTION neurotech.sync_auth_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF TG_OP = 'DELETE' THEN DELETE FROM neurotech.auth_user WHERE id = OLD.id::text; RETURN OLD; END IF;
 INSERT INTO neurotech.auth_user(id,name,email,email_verified,created_at,updated_at)
 VALUES(NEW.id::text, left(coalesce(NEW.raw_user_meta_data->>'name','Student'),100), NEW.email,
 CASE WHEN NEW.email_confirmed_at IS NULL THEN 0 ELSE 1 END,
 (extract(epoch from NEW.created_at)*1000)::bigint, (extract(epoch from now())*1000)::bigint)
 ON CONFLICT(id) DO UPDATE SET name=excluded.name,email=excluded.email,email_verified=excluded.email_verified,updated_at=excluded.updated_at;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION neurotech.sync_auth_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER neurotech_sync_user AFTER INSERT OR UPDATE OR DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION neurotech.sync_auth_user();
INSERT INTO neurotech.auth_user(id,name,email,email_verified,created_at,updated_at)
SELECT id::text,left(coalesce(raw_user_meta_data->>'name','Student'),100),email,
CASE WHEN email_confirmed_at IS NULL THEN 0 ELSE 1 END,
(extract(epoch from created_at)*1000)::bigint,(extract(epoch from now())*1000)::bigint
FROM auth.users WHERE email IS NOT NULL;

CREATE FUNCTION neurotech.enqueue_enrolment() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF (TG_OP = 'INSERT' AND NEW.status = 'pending') OR (TG_OP = 'UPDATE' AND OLD.status <> NEW.status AND NEW.status IN ('pending','approved','declined','revoked')) THEN
  INSERT INTO neurotech.enrolment_mail(id,enrolment_id,program,event,student_name,student_email,created_at)
  SELECT replace(gen_random_uuid()::text,'-',''),NEW.id,NEW.program,NEW.status,name,email,NEW.updated_at
  FROM neurotech.auth_user WHERE id=NEW.user_id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION neurotech.enqueue_enrolment() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER enrolment_mail_event AFTER INSERT OR UPDATE OF status ON neurotech.student_enrolment FOR EACH ROW EXECUTE FUNCTION neurotech.enqueue_enrolment();

ALTER TABLE neurotech.auth_user ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.student_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.student_enrolment ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.learning_resource ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.enquiry_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.enrolment_mail ENABLE ROW LEVEL SECURITY;
ALTER TABLE neurotech.local_auth_mail ENABLE ROW LEVEL SECURITY;

-- Storage is private. No public read/upload policies are created.
INSERT INTO storage.buckets(id,name,public) VALUES ('learning-resources','learning-resources',false) ON CONFLICT(id) DO NOTHING;
