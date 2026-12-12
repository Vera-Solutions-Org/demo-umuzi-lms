-- 003_exam_options_filled.sql: the options check from 002 let through an empty list (array_length of '{}' is NULL,
-- and a NULL check passes) and NULL slots. Replace it with one that needs exactly four filled slots (AC-3, TQ1).
-- Changes no rows: it only swaps a check on exam_questions.

alter table exam_questions
  drop constraint exam_questions_options_check,
  add constraint exam_questions_options_check
    check (coalesce(array_length(options, 1), 0) = 4 and array_position(options, null) is null);
