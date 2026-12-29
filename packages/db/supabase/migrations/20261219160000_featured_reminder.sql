-- The end date (`featured_until`) the owner was last reminded about, so a
-- placement gets one "ending soon" email. Extending moves `featured_until`,
-- which no longer matches, so the extended placement gets its own reminder.
alter table public.companies
  add column featured_reminder_for timestamptz;
