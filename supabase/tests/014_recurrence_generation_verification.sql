-- =====================================================
-- STRUCTURA LIFE
-- Recurrence Generation Verification
-- =====================================================

BEGIN;

CREATE TEMP TABLE recurrence_generation_test_results (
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

    -- Establish the authenticated user context.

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
        'TEST - Daily recurrence',
        'Temporary recurrence generation verification',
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
        'TEST - Seven daily occurrences',
        'daily',
        1,
        'calendar',
        'America/Toronto',
        DATE '2030-01-01',
        DATE '2030-01-07',
        'automatic',
        true,
        false
    )
    RETURNING id INTO v_rule_id;

    -- Generate occurrences.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-01',
        DATE '2030-01-07'
    );

    -- Test 01: Total occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '01 - Total generated occurrences',
        7,
        v_count
    );

    -- Test 02: Distinct scheduled dates.

    SELECT count(DISTINCT scheduled_date)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '02 - Distinct scheduled dates',
        7,
        v_count
    );

    -- Test 03: Occurrences outside the requested period.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND (
          scheduled_date < DATE '2030-01-01'
          OR scheduled_date > DATE '2030-01-07'
      );

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '03 - Occurrences outside requested period',
        0,
        v_count
    );

    -- Test 04: Correct workspace association.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND workspace_id = v_workspace_id;

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '04 - Correct workspace association',
        7,
        v_count
    );

    -- Test 05: Unique occurrence keys.

    SELECT count(DISTINCT occurrence_key)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '05 - Unique occurrence keys',
        7,
        v_count
    );

    -- Test 06: Correct estimated duration.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND estimated_minutes = 30;

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '06 - Correct estimated duration',
        7,
        v_count
    );

    -- Test 07: Correct occurrence status.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'scheduled';

    INSERT INTO recurrence_generation_test_results
    VALUES (
        '07 - Correct occurrence status',
        7,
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
FROM recurrence_generation_test_results
ORDER BY verification;

ROLLBACK;
