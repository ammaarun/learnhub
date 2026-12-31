-- Idempotent seed of LearnHub milestone achievements.
-- Additive only; never modifies existing rows or schema.
INSERT INTO achievements (code, title, description, icon_name, xp_reward) VALUES
    ('FIRST_LESSON', 'First Lesson', 'Complete your very first interactive lesson.', 'CheckCircle2', 25),
    ('FIRST_QUIZ_PASSED', 'First Quiz Passed', 'Pass your first server-graded quiz assessment.', 'ClipboardCheck', 50),
    ('STREAK_7_DAYS', '7-Day Streak', 'Keep your daily learning streak going for 7 consecutive days.', 'Flame', 100),
    ('COURSE_CHAMPION', 'Course Champion', 'Complete 100% of lessons in a course.', 'Trophy', 150),
    ('PERFECT_QUIZ', 'Perfect Quiz Score', 'Achieve a 100% score on any submitted quiz.', 'Sparkles', 100)
ON CONFLICT (code) DO NOTHING;
