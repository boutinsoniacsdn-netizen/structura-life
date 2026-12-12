-- =====================================================
-- STRUCTURA LIFE
-- Recurrence Duplicate Prevention Verification
-- =====================================================

BEGIN;

CREATE TEMP TABLE recurrence_duplicate_test_results (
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
    v_count integer;
BEGIN

    -- Select an existing workspace owner.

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

    -- Create a temporary test task.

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
        'TEST - Duplicate prevention',
        'Temporary duplicate prevention verification',
        30,
        30,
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
        end_date,
        scheduling_mode,
        is_active,
        is_paused
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        v_user_id,
        'TEST - Duplicate prevention rule',
        'daily',
        1,
        'calendar',
        'America/Toronto',
        DATE '2030-01-01',
        DATE '2030-01-31',
        'automatic',
        true,
        false
    )
    RETURNING id INTO v_rule_id;

    -- First generation.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-01',
        DATE '2030-01-07'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '01 - First generation',
        7,
        v_count
    );

    -- Second generation: identical period.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-01',
        DATE '2030-01-07'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '02 - Repeated generation',
        7,
        v_count
    );

    -- Third generation: identical period again.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-01',
        DATE '2030-01-07'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '03 - Third generation',
        7,
        v_count
    );

    -- Generate an overlapping period.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-05',
        DATE '2030-01-10'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '04 - Overlapping period',
        10,
        v_count
    );

    -- Verify unique occurrence keys.

    SELECT count(DISTINCT occurrence_key)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '05 - Unique occurrence keys',
        10,
        v_count
    );

    -- Verify distinct scheduled dates.

    SELECT count(DISTINCT scheduled_date)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '06 - Distinct scheduled dates',
        10,
        v_count
    );

    -- Verify absence of duplicate keys.

    SELECT count(*)::integer
    INTO v_count
    FROM (
        SELECT occurrence_key
        FROM public.recurrence_occurrences
        WHERE recurrence_rule_id = v_rule_id
        GROUP BY occurrence_key
        HAVING count(*) > 1
    ) AS duplicate_keys;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '07 - Duplicate occurrence keys',
        0,
        v_count
    );

    -- Verify absence of duplicate dates.

    SELECT count(*)::integer
    INTO v_count
    FROM (
        SELECT scheduled_date
        FROM public.recurrence_occurrences
        WHERE recurrence_rule_id = v_rule_id
        GROUP BY scheduled_date
        HAVING count(*) > 1
    ) AS duplicate_dates;

    INSERT INTO recurrence_duplicate_test_results
    VALUES (
        '08 - Duplicate scheduled dates',
        0,
        v_count
    );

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
FROM recurrence_duplicate_test_results
ORDER BY verification;

ROLLBACK;
