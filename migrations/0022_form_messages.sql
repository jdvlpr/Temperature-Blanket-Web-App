-- Messages from the site's and the iPhone app's forms: yarn requests, colorway
-- corrections and weather data feedback (src/lib/server/forms/messages.ts).
-- Each is saved, then emailed to the site's owner; one that couldn't be emailed
-- is tried again when the next arrives. Emailed ones are deleted after a while.
-- Never the IP address (the per-IP limit is a hash in "codeRequestLimit").
-- Times are milliseconds since the epoch.
create table "formMessage" (
  "id" text primary key not null,
  "createdAt" integer not null,
  "subject" text not null,
  "body" text not null,
  -- Given by the person for a reply
  "email" text,
  -- Null until it's emailed
  "emailedAt" integer
);

create index "formMessage_emailedAt_idx" on "formMessage" ("emailedAt", "createdAt");
