-- =====================================================
-- STRUCTURA LIFE
-- Recurrence Seasonal Windows Verification
-- =====================================================

BEGIN;

CREATE TEMP TABLE seasonal_window_test_results (
    verification text,
    expected integer,
    actual integer
) ON COMMIT DROP;

DO $$
DECLARE
    v_user_id uuid;
    v_workspace_id uuid;
    v_task_id uuid;
    v_rule_id uuid;
    v_window_id uuid;
    v_count integer;
BEGIN

    -- Select an existing workspace.

    SELECT owner_id, id
    INTO v_user_id, v_workspace_id
    FROM public.workspaces
    ORDER BY created_at, id
    LIMIT 1;

    IF v_workspace_id IS NULL THEN
        RAISE EXCEPTION 'No workspace available for testing';
    END IF;

    -- Establish user context.

    PERFORM set_config(
        'request.jwt.claim.sub',
        v_user_id::text,
        true
    );

    PERFORM set_config(
        'request.jwt.claims',
        json_build_object(
            'sub', v_user_id,
            'role', 'authenticated'
        )::text,
        true
    );

    -- Create a temporary seasonal task.

    INSERT INTO public.tasks (
        workspace_id,
        created_by,
        title,
        description,
        estimated_minutes,
        active_minutes,
        passive_minutes
    )
    VALUES (
        v_workspace_id,
        v_user_id,
        'TEST - Spring cleaning',
        'Temporary seasonal window verification',
        60,
        60,
        0
    )
    RETURNING id INTO v_task_id;

    -- Create a daily recurrence rule.

    INSERT INTO public.recurrence_rules (
        workspace_id,
        task_id,
        created_by,
        name,
        frequency,
        interval_value,
        recurrence_basis,
        timezone,
        start_date,
        scheduling_mode,
        is_active,
        is_paused
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        v_user_id,
        'TEST - Seasonal spring cleaning',
        'daily',
        1,
        'calendar',
        'America/Toronto',
        DATE '2030-01-01',
        'automatic',
        true,
        false
    )
    RETURNING id INTO v_rule_id;

    -- Create an annual spring window.

    INSERT INTO public.recurrence_windows (
        workspace_id,
        recurrence_rule_id,
        created_by,
        name,
        description,
        window_type,
        season,
        start_month,
        start_day,
        end_month,
        end_day,
        minimum_occurrences,
        allow_rescheduling,
        allow_split,
        is_active
    )
    VALUES (
        v_workspace_id,
        v_rule_id,
        v_user_id,
        'TEST - Spring window',
        'March 20 to April 30',
        'annual',
        'spring',
        3,
        20,
        4,
        30,
        1,
        true,
        true,
        true
    )
    RETURNING id INTO v_window_id;

    -- Generate occurrences across the window boundaries.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-03-15',
        DATE '2030-05-05'
    );

    -- Verify total occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO seasonal_window_test_results
    VALUES ('01 - Total seasonal occurrences', 42, v_count);

    -- Verify no occurrences before the window.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_date < DATE '2030-03-20';

    INSERT INTO seasonal_window_test_results
    VALUES ('02 - Occurrences before window', 0, v_count);

    -- Verify no occurrences after the window.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_date > DATE '2030-04-30';

    INSERT INTO seasonal_window_test_results
    VALUES ('03 - Occurrences after window', 0, v_count);

    -- Verify the first permitted date.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_date = DATE '2030-03-20';

    INSERT INTO seasonal_window_test_results
    VALUES ('04 - First permitted date', 1, v_count);

    -- Verify the last permitted date.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_date = DATE '2030-04-30';

    INSERT INTO seasonal_window_test_results
    VALUES ('05 - Last permitted date', 1, v_count);

    -- Verify March occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND EXTRACT(MONTH FROM scheduled_date) = 3;

    INSERT INTO seasonal_window_test_results
    VALUES ('06 - March occurrences', 12, v_count);

    -- Verify April occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND EXTRACT(MONTH FROM scheduled_date) = 4;

    INSERT INTO seasonal_window_test_results
    VALUES ('07 - April occurrences', 30, v_count);

    -- Verify window associations.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND window_id = v_window_id;

    INSERT INTO seasonal_window_test_results
    VALUES ('08 - Correct window associations', 42, v_count);

    -- Repeat generation to verify duplicate prevention.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-03-15',
        DATE '2030-05-05'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO seasonal_window_test_results
    VALUES ('09 - Repeated seasonal generation', 42, v_count);

    -- Verify recurrence during the following year.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2031-03-15',
        DATE '2031-05-05'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_date BETWEEN
          DATE '2031-03-20' AND DATE '2031-04-30';

    INSERT INTO seasonal_window_test_results
    VALUES ('10 - Following year occurrences', 42, v_count);

    -- Verify combined occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO seasonal_window_test_results
    VALUES ('11 - Combined annual occurrences', 84, v_count);

    -- Verify unique occurrence keys.

    SELECT count(DISTINCT occurrence_key)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO seasonal_window_test_results
    VALUES ('12 - Unique occurrence keys', 84, v_count);

END;
$$;

SELECT
    verification,
    expected,
    actual,
    CASE
        WHEN expected = actual THEN 'PASS'
        ELSE 'FAIL'
    END AS result
FROM seasonal_window_test_results
ORDER BY verification;

ROLLBACK;
