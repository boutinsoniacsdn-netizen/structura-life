-- =====================================================
-- STRUCTURA LIFE
-- Recurrence Multiple Time Slots Verification
-- =====================================================

BEGIN;

CREATE TEMP TABLE recurrence_time_slot_test_results (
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

    -- Create a temporary task.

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
        'TEST - Feed animals',
        'Temporary multiple time slots verification',
        15,
        15,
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
        'TEST - Daily animal feeding',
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

    -- Create three daily time slots.

    INSERT INTO public.recurrence_time_slots (
        workspace_id,
        recurrence_rule_id,
        created_by,
        label,
        preferred_time,
        duration_minutes,
        scheduling_mode,
        sort_order,
        is_active
    )
    VALUES
    (
        v_workspace_id,
        v_rule_id,
        v_user_id,
        'Morning',
        TIME '07:00',
        15,
        'fixed',
        1,
        true
    ),
    (
        v_workspace_id,
        v_rule_id,
        v_user_id,
        'Noon',
        TIME '12:00',
        20,
        'fixed',
        2,
        true
    ),
    (
        v_workspace_id,
        v_rule_id,
        v_user_id,
        'Evening',
        TIME '18:00',
        25,
        'fixed',
        3,
        true
    );

    -- Generate occurrences for seven days.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-01',
        DATE '2030-01-07'
    );

    -- Verify total occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('01 - Total occurrences', 21, v_count);

    -- Verify distinct dates.

    SELECT count(DISTINCT scheduled_date)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('02 - Distinct scheduled dates', 7, v_count);

    -- Verify morning occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_time = TIME '07:00';

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('03 - Morning occurrences', 7, v_count);

    -- Verify noon occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_time = TIME '12:00';

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('04 - Noon occurrences', 7, v_count);

    -- Verify evening occurrences.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_time = TIME '18:00';

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('05 - Evening occurrences', 7, v_count);

    -- Verify morning duration.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_time = TIME '07:00'
      AND estimated_minutes = 15;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('06 - Morning duration', 7, v_count);

    -- Verify noon duration.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_time = TIME '12:00'
      AND estimated_minutes = 20;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('07 - Noon duration', 7, v_count);

    -- Verify evening duration.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND scheduled_time = TIME '18:00'
      AND estimated_minutes = 25;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('08 - Evening duration', 7, v_count);

    -- Verify unique occurrence keys.

    SELECT count(DISTINCT occurrence_key)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('09 - Unique occurrence keys', 21, v_count);

    -- Verify three occurrences per day.

    SELECT count(*)::integer
    INTO v_count
    FROM (
        SELECT scheduled_date
        FROM public.recurrence_occurrences
        WHERE recurrence_rule_id = v_rule_id
        GROUP BY scheduled_date
        HAVING count(*) = 3
    ) AS complete_days;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('10 - Days with three occurrences', 7, v_count);

    -- Repeat generation.

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-01-01',
        DATE '2030-01-07'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('11 - Repeated generation', 21, v_count);

    -- Verify time slot associations.

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences AS o
    JOIN public.recurrence_time_slots AS s
      ON s.id = o.time_slot_id
     AND s.workspace_id = o.workspace_id
     AND s.recurrence_rule_id = o.recurrence_rule_id
    WHERE o.recurrence_rule_id = v_rule_id
      AND o.scheduled_time = s.preferred_time;

    INSERT INTO recurrence_time_slot_test_results
    VALUES ('12 - Correct time slot associations', 21, v_count);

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
FROM recurrence_time_slot_test_results
ORDER BY verification;

ROLLBACK;
