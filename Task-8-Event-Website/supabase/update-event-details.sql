-- Run once in Supabase SQL Editor to replace the seeded dummy date/time
-- with the real event details (Saturday 30 January 2027, 10:00 AM WAT).
update public.events
set starts_at = timestamptz '2027-01-30 10:00:00+01',
    venue = 'Molyko, Buea, Cameroon',
    description = 'A Saturday morning of live demos and honest talk about building software from Buea. Limited seats — register early, or join the waiting list.',
    capacity = 30
where slug = 'buea-builders-meetup';
