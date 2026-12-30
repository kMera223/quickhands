-- Two new job stages between 'held' and 'confirmed'.
-- They are alone in this file because Postgres can't use a new enum value
-- in the same transaction (= the same migration) that adds it.
alter type public.job_status add value 'in_progress' before 'confirmed';
alter type public.job_status add value 'work_done' before 'confirmed';
