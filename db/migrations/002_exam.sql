-- 002_exam.sql: exam questions for a course, and a score on each completion. All data is fictional.

-- One row per question, numbered 1..5 within a course, with four options and the number of the correct one.
-- The unique position check is deferred to the end of the transaction, as for course_pages, so a save can
-- replace or renumber a course's questions in one go.
create table exam_questions (
  id              serial primary key,
  course_id       int      not null references courses (id) on delete cascade,
  position        int      not null check (position between 1 and 5),
  question        text     not null,
  option_1        text     not null,
  option_2        text     not null,
  option_3        text     not null,
  option_4        text     not null,
  correct_option  smallint not null check (correct_option between 1 and 4),
  constraint exam_questions_position_unique unique (course_id, position) deferrable initially deferred
);

-- The learner's exam score, a whole percent. Null for completions recorded before exams existed.
alter table course_completions add column score_percent smallint check (score_percent between 0 and 100);
