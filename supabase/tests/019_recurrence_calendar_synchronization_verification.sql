BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.11.4.8
-- Recurrence Calendar Synchronization Verification
-- =====================================================

CREATE TEMP TABLE calendar_sync_test_results (
    verification text NOT NULL,
    expected integer NOT NULL,
    actual integer NOT NULL
) ON COMMIT DROP;

GRANT SELECT, INSERT
ON TABLE calendar_sync_test_results
TO authenticated;

-- =====================================================
-- SELECT TEST WORKSPACE
-- =====================================================

DO $$
DECLARE
    v_user_id uuid;
    v_workspace_id uuid;
BEGIN

    SELECT w.owner_id, w.id
    INTO v_user_id, v_workspace_id
    FROM public.workspaces AS w
    WHERE w.workspace_type = 'personal'
      AND EXISTS (
          SELECT 1
          FROM public.calendars AS c
          WHERE c.workspace_id = w.id
            AND c.is_default = true
            AND c.is_archived = false
      )
    ORDER BY w.created_at, w.id
    LIMIT 1;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'TEST_WORKSPACE_NOT_FOUND';
    END IF;

    PERFORM set_config(
        'request.jwt.claim.sub',
        v_user_id::text,
        true
    );

    PERFORM set_config(
        'request.jwt.claims',
        jsonb_build_object(
            'sub', v_user_id,
            'role', 'authenticated'
        )::text,
        true
    );

    PERFORM set_config(
        'structura.test_workspace_id',
        v_workspace_id::text,
        true
    );

END;
$$;

SET LOCAL ROLE authenticated;

-- =====================================================
-- CREATE TEST DATA
-- =====================================================

DO $$
DECLARE

    v_workspace_id uuid :=
        current_setting(
            'structura.test_workspace_id'
        )::uuid;

    v_task_id uuid;
    v_rule_id uuid;
    v_calendar_id uuid;
    v_occurrence_id uuid;
    v_event_id uuid;
    v_returned_event_id uuid;

    v_pipeline_result jsonb;
    v_count integer;

BEGIN

    SELECT id
    INTO v_calendar_id
    FROM public.calendars
    WHERE workspace_id = v_workspace_id
      AND is_default = true
      AND is_archived = false;

    -- Create temporary source task.

    INSERT INTO public.tasks (
        workspace_id,
        title,
        description,
        estimated_minutes,
        active_minutes,
        color,
        priority
    )
    VALUES (
        v_workspace_id,
        'Calendar synchronization test',
        'Temporary automated verification',
        30,
        30,
        '#10B981',
        'normal'
    )
    RETURNING id INTO v_task_id;

    -- Create daily recurrence rule.

    INSERT INTO public.recurrence_rules (
        workspace_id,
        task_id,
        name,
        frequency,
        interval_value,
        recurrence_basis,
        timezone,
        start_date,
        scheduling_mode
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        'Calendar synchronization test rule',
        'daily',
        1,
        'calendar',
        'America/Toronto',
        DATE '2030-06-01',
        'automatic'
    )
    RETURNING id INTO v_rule_id;

    -- Create morning time slot.

    INSERT INTO public.recurrence_time_slots (
        workspace_id,
        recurrence_rule_id,
        label,
        preferred_time,
        duration_minutes
    )
    VALUES (
        v_workspace_id,
        v_rule_id,
        'Morning',
        TIME '08:00',
        30
    );

    -- =================================================
    -- TEST 01 - COMPLETE PROCESSING PIPELINE
    -- =================================================

    v_pipeline_result :=
        public.process_recurrence_rule(
            v_rule_id,
            DATE '2030-06-01',
            DATE '2030-06-07'
        );

    INSERT INTO calendar_sync_test_results
    VALUES (
        '01 - Generated occurrences',
        7,
        COALESCE(
            (v_pipeline_result
                ->> 'generated_occurrences')::integer,
            -1
        )
    );

    INSERT INTO calendar_sync_test_results
    VALUES (
        '02 - Synchronized occurrences',
        7,
        COALESCE(
            (v_pipeline_result
                ->> 'synchronized_occurrences')::integer,
            -1
        )
    );

    -- =================================================
    -- TEST 02 - CALENDAR EVENT ASSOCIATIONS
    -- =================================================

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND calendar_event_id IS NOT NULL;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '03 - Linked calendar events',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '04 - Total calendar events',
        7,
        v_count
    );

    SELECT count(DISTINCT calendar_event_id)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '05 - Unique event associations',
        7,
        v_count
    );

    -- =================================================
    -- TEST 03 - WORKSPACE AND DEFAULT CALENDAR
    -- =================================================

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND workspace_id = v_workspace_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '06 - Correct workspace',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND calendar_id = v_calendar_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '07 - Correct default calendar',
        7,
        v_count
    );

    -- =================================================
    -- TEST 04 - EVENT PROPERTIES
    -- =================================================

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND event_type = 'task';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '08 - Correct event type',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND status = 'scheduled';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '09 - Correct event status',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND color = '#10B981';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '10 - Correct inherited color',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND scheduling_mode = 'automatic';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '11 - Correct scheduling mode',
        7,
        v_count
    );

    -- =================================================
    -- TEST 05 - DATES AND TIMES
    -- =================================================

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND all_day = false
      AND (
          starts_at AT TIME ZONE 'America/Toronto'
      )::time = TIME '08:00';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '12 - Correct local start time',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id
      AND ends_at - starts_at = INTERVAL '30 minutes';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '13 - Correct event duration',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences AS o
    JOIN public.calendar_events AS e
      ON e.id = o.calendar_event_id
     AND e.workspace_id = o.workspace_id
    WHERE o.recurrence_rule_id = v_rule_id
      AND (
          e.starts_at AT TIME ZONE 'America/Toronto'
      )::date = o.scheduled_date;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '14 - Correct event dates',
        7,
        v_count
    );

    -- =================================================
    -- TEST 06 - REPEATED SYNCHRONIZATION
    -- =================================================

    SELECT id, calendar_event_id
    INTO v_occurrence_id, v_event_id
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-01';

    PERFORM public.sync_recurrence_calendar(
        v_rule_id,
        DATE '2030-06-01',
        DATE '2030-06-07'
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '15 - Repeated synchronization',
        7,
        v_count
    );

    v_returned_event_id :=
        public.sync_recurrence_occurrence(
            v_occurrence_id
        );

    INSERT INTO calendar_sync_test_results
    VALUES (
        '16 - Original event identity preserved',
        1,
        CASE
            WHEN v_returned_event_id = v_event_id
            THEN 1
            ELSE 0
        END
    );

    -- =================================================
    -- TEST 07 - OCCURRENCE MODIFICATION
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET title = 'Updated calendar synchronization test',
        is_modified = true
    WHERE id = v_occurrence_id;

    PERFORM public.sync_recurrence_occurrence(
        v_occurrence_id
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE id = v_event_id
      AND title = 'Updated calendar synchronization test';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '17 - Modified title synchronized',
        1,
        v_count
    );

    -- =================================================
    -- TEST 08 - CANCELLATION SYNCHRONIZATION
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'cancelled'
    WHERE id = v_occurrence_id;

    PERFORM public.sync_recurrence_occurrence(
        v_occurrence_id
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE id = v_event_id
      AND status = 'cancelled';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '18 - Cancellation synchronized',
        1,
        v_count
    );

    -- =================================================
    -- TEST 09 - LOCKED EVENT PROTECTION
    -- =================================================

    UPDATE public.calendar_events
    SET is_locked = true
    WHERE id = v_event_id;

    UPDATE public.recurrence_occurrences
    SET title = 'This title must not overwrite locked event'
    WHERE id = v_occurrence_id;

    PERFORM public.sync_recurrence_occurrence(
        v_occurrence_id
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE id = v_event_id
      AND is_locked = true
      AND title = 'Updated calendar synchronization test';

    INSERT INTO calendar_sync_test_results
    VALUES (
        '19 - Locked event protection',
        1,
        v_count
    );

    -- =================================================
    -- TEST 10 - FINAL DATA INTEGRITY
    -- =================================================

    SELECT count(*)::integer
    INTO v_count
    FROM public.calendar_events
    WHERE task_id = v_task_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '20 - Final calendar event count',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '21 - Final occurrence count',
        7,
        v_count
    );

    SELECT count(*)::integer
    INTO v_count
    FROM (
        SELECT calendar_event_id
        FROM public.recurrence_occurrences
        WHERE recurrence_rule_id = v_rule_id
          AND calendar_event_id IS NOT NULL
        GROUP BY calendar_event_id
        HAVING count(*) > 1
    ) AS duplicates;

    INSERT INTO calendar_sync_test_results
    VALUES (
        '22 - Duplicate calendar event associations',
        0,
        v_count
    );

END;
$$;

-- =====================================================
-- DISPLAY RESULTS
-- =====================================================

SELECT
    verification,
    expected,
    actual,
    CASE
        WHEN expected = actual THEN 'PASS'
        ELSE 'FAIL'
    END AS result
FROM calendar_sync_test_results
ORDER BY verification;

RESET ROLE;

ROLLBACK;
