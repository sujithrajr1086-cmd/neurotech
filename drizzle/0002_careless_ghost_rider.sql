CREATE TABLE `enrolment_mail` (
	`id` text PRIMARY KEY NOT NULL,
	`enrolment_id` text NOT NULL,
	`program` text NOT NULL,
	`event` text NOT NULL,
	`student_name` text NOT NULL,
	`student_email` text NOT NULL,
	`payload` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`first_attempt_at` integer,
	`last_attempt_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `enquiries` ADD `follow_up_status` text DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `staff_notes` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `revision` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `updated_by` text;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `updated_at` integer;--> statement-breakpoint
CREATE TRIGGER enrolment_mail_insert AFTER INSERT ON student_enrolment
WHEN NEW.status = 'pending'
BEGIN
  INSERT INTO enrolment_mail (id,enrolment_id,program,event,student_name,student_email,created_at)
  SELECT lower(hex(randomblob(16))),NEW.id,NEW.program,NEW.status,name,email,NEW.updated_at FROM auth_user WHERE id=NEW.user_id;
END;
--> statement-breakpoint
CREATE TRIGGER enrolment_mail_update AFTER UPDATE OF status ON student_enrolment
WHEN OLD.status <> NEW.status AND NEW.status IN ('pending','approved','declined','revoked')
BEGIN
  INSERT INTO enrolment_mail (id,enrolment_id,program,event,student_name,student_email,created_at)
  SELECT lower(hex(randomblob(16))),NEW.id,NEW.program,NEW.status,name,email,NEW.updated_at FROM auth_user WHERE id=NEW.user_id;
END;
