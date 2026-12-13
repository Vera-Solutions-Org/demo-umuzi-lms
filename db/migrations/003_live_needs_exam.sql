-- 003_live_needs_exam.sql: a Live course now needs an exam (AC-4, Q1). Any Live course without one goes back
-- to Draft, so existing data obeys the rule; an admin adds its exam and sets it Live again by hand.
update courses set status = 'draft', updated_at = now()
where status = 'live'
  and not exists (select 1 from exam_questions q where q.course_id = courses.id);
