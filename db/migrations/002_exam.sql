-- 002_exam.sql: a course's exam, and the score a learner got. Add-only; no existing row changes.

-- One row per question, numbered 1..5 within a course. Each question has exactly four options (an array),
-- and `correct_option` is the index (0..3) of the right one. The unique check is deferred so a whole exam
-- can be replaced inside one transaction.
create table exam_questions (
  id              serial primary key,
  course_id       int  not null references courses (id) on delete cascade,
  position        int  not null check (position between 1 and 5),
  prompt          text not null,
  options         text[] not null check (cardinality(options) = 4),
  correct_option  int  not null check (correct_option between 0 and 3),
  constraint exam_questions_position_unique unique (course_id, position) deferrable initially deferred
);

-- The score a learner got on the exam, as a whole percent. Empty for completions made before exams existed.
alter table course_completions
  add column score_percent int check (score_percent between 0 and 100);
