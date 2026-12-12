-- 002_exam_questions.sql: a course's exam, one row per question (TQ1).
-- The database holds the shape of a question too: exactly four options, and the correct one is 0-3 (AC-3).
-- Questions are numbered 1..N within a course; saveExam replaces the whole exam at once (TQ4).

create table exam_questions (
  id              serial primary key,
  course_id       int    not null references courses (id) on delete cascade,
  position        int    not null check (position > 0),
  prompt          text   not null,
  options         text[] not null check (array_length(options, 1) = 4),
  correct_option  int    not null check (correct_option between 0 and 3),
  unique (course_id, position)
);
