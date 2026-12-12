BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.11.4.7 - Recurrence Exceptions Verification
-- =====================================================

CREATE TEMP TABLE exception_test_results (
    verification text,
    expected integer,
    actual integer
) ON COMMIT DROP;


-- =====================================================
-- PREPARE TEST USER
-- =====================================================

DO $$
DECLARE
    v_user_id uuid;
    v_workspace_id uuid;
BEGIN

    SELECT
        w.owner_id,
        w.id
    INTO
        v_user_id,
        v_workspace_id
    FROM public.workspaces AS w
    WHERE w.workspace_type = 'personal'
    ORDER BY w.created_at, w.id
    LIMIT 1;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'TEST_USER_NOT_FOUND';
    END IF;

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

    PERFORM set_config(
        'structura.test_workspace_id',
        v_workspace_id::text,
        true
    );

END;
$$;


GRANT SELECT, INSERT
ON TABLE exception_test_results
TO authenticated;

SET LOCAL ROLE authenticated;


-- =====================================================
-- EXECUTE EXCEPTION TESTS
-- =====================================================

DO $$
DECLARE

    v_workspace_id uuid;

    v_task_id uuid;
    v_rule_id uuid;

    v_occurrence public.recurrence_occurrences%ROWTYPE;

    v_exception_id uuid;

    v_count integer;
    v_applied boolean;

    v_protected boolean;

BEGIN

    v_workspace_id :=
        current_setting(
            'structura.test_workspace_id'
        )::uuid;


    -- =================================================
    -- CREATE TEMPORARY TEST TASK
    -- =================================================

    INSERT INTO public.tasks (
        workspace_id,
        title,
        description,
        estimated_minutes
    )
    VALUES (
        v_workspace_id,
        'TEST 018 - Daily routine',
        'Temporary exception verification',
        30
    )
    RETURNING id INTO v_task_id;


    -- =================================================
    -- CREATE DAILY RECURRENCE
    -- =================================================

    INSERT INTO public.recurrence_rules (
        workspace_id,
        task_id,
        name,
        frequency,
        interval_value,
        start_date
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        'TEST 018 - Daily recurrence',
        'daily',
        1,
        DATE '2030-06-01'
    )
    RETURNING id INTO v_rule_id;


    -- =================================================
    -- GENERATE SEVEN OCCURRENCES
    -- =================================================

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-06-01',
        DATE '2030-06-07'
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO exception_test_results
    VALUES (
        '01 - Initial occurrences',
        7,
        v_count
    );


    -- =================================================
    -- TEST 02 - CANCEL INDIVIDUAL OCCURRENCE
    -- =================================================

    SELECT *
    INTO STRICT v_occurrence
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-02';

    INSERT INTO public.recurrence_exceptions (
        workspace_id,
        recurrence_rule_id,
        occurrence_key,
        exception_type,
        original_date,
        original_time,
        reason
    )
    VALUES (
        v_workspace_id,
        v_rule_id,
        v_occurrence.occurrence_key,
        'cancel',
        v_occurrence.original_date,
        v_occurrence.original_time,
        'TEST 018 - Cancellation'
    )
    RETURNING id INTO v_exception_id;

    v_applied :=
        public.apply_recurrence_exception(
            v_exception_id
        );

    INSERT INTO exception_test_results
    VALUES (
        '02 - Cancellation applied',
        1,
        CASE WHEN v_applied THEN 1 ELSE 0 END
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND status = 'cancelled'
      AND is_modified = true;

    INSERT INTO exception_test_results
    VALUES (
        '03 - Cancelled occurrence status',
        1,
        v_count
    );


    -- =================================================
    -- PREVENT DUPLICATE EXCEPTION APPLICATION
    -- =================================================

    v_applied :=
        public.apply_recurrence_exception(
            v_exception_id
        );

    INSERT INTO exception_test_results
    VALUES (
        '04 - Repeated exception application',
        0,
        CASE WHEN v_applied THEN 1 ELSE 0 END
    );


    -- =================================================
    -- TEST 05 - SKIP INDIVIDUAL OCCURRENCE
    -- =================================================

    SELECT *
    INTO STRICT v_occurrence
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-03';

    INSERT INTO public.recurrence_exceptions (
        workspace_id,
        recurrence_rule_id,
        occurrence_key,
        exception_type,
        original_date,
        original_time,
        reason
    )
    VALUES (
        v_workspace_id,
        v_rule_id,
        v_occurrence.occurrence_key,
        'skip',
        v_occurrence.original_date,
        v_occurrence.original_time,
        'TEST 018 - Skip occurrence'
    )
    RETURNING id INTO v_exception_id;

    v_applied :=
        public.apply_recurrence_exception(
            v_exception_id
        );

    INSERT INTO exception_test_results
    VALUES (
        '05 - Skip applied',
        1,
        CASE WHEN v_applied THEN 1 ELSE 0 END
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND status = 'skipped'
      AND is_modified = true;

    INSERT INTO exception_test_results
    VALUES (
        '06 - Skipped occurrence status',
        1,
        v_count
    );


    -- =================================================
    -- TEST 07 - RESCHEDULE OCCURRENCE
    -- =================================================

    SELECT *
    INTO STRICT v_occurrence
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-04';

    INSERT INTO public.recurrence_exceptions (
        workspace_id,
        recurrence_rule_id,
        occurrence_key,
        exception_type,
        original_date,
        original_time,
        replacement_date,
        replacement_time,
        replacement_duration_minutes,
        reason
    )
    VALUES (
        v_workspace_id,
        v_rule_id,
        v_occurrence.occurrence_key,
        'reschedule',
        v_occurrence.original_date,
        v_occurrence.original_time,
        DATE '2030-06-10',
        TIME '14:00:00',
        45,
        'TEST 018 - Reschedule occurrence'
    )
    RETURNING id INTO v_exception_id;

    v_applied :=
        public.apply_recurrence_exception(
            v_exception_id
        );

    INSERT INTO exception_test_results
    VALUES (
        '07 - Reschedule applied',
        1,
        CASE WHEN v_applied THEN 1 ELSE 0 END
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND scheduled_date = DATE '2030-06-10';

    INSERT INTO exception_test_results
    VALUES (
        '08 - Replacement date',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND scheduled_time = TIME '14:00:00';

    INSERT INTO exception_test_results
    VALUES (
        '09 - Replacement time',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND estimated_minutes = 45;

    INSERT INTO exception_test_results
    VALUES (
        '10 - Replacement duration',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND original_date = DATE '2030-06-04'
      AND occurrence_key = v_occurrence.occurrence_key;

    INSERT INTO exception_test_results
    VALUES (
        '11 - Original occurrence identity preserved',
        1,
        v_count
    );

    SELECT reschedule_count
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id;

    INSERT INTO exception_test_results
    VALUES (
        '12 - Reschedule counter',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND starts_at = (
          TIMESTAMP '2030-06-10 14:00:00'
          AT TIME ZONE timezone
      )
      AND ends_at - starts_at = INTERVAL '45 minutes';

    INSERT INTO exception_test_results
    VALUES (
        '13 - Recalculated timestamps',
        1,
        v_count
    );


    -- =================================================
    -- TEST 14 - PROTECT LOCKED OCCURRENCE
    -- =================================================

    SELECT *
    INTO STRICT v_occurrence
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-05';

    UPDATE public.recurrence_occurrences
    SET is_locked = true
    WHERE id = v_occurrence.id;

    INSERT INTO public.recurrence_exceptions (
        workspace_id,
        recurrence_rule_id,
        occurrence_key,
        exception_type,
        original_date,
        original_time,
        reason
    )
    VALUES (
        v_workspace_id,
        v_rule_id,
        v_occurrence.occurrence_key,
        'cancel',
        v_occurrence.original_date,
        v_occurrence.original_time,
        'TEST 018 - Locked occurrence'
    )
    RETURNING id INTO v_exception_id;

    v_protected := false;

    BEGIN

        PERFORM public.apply_recurrence_exception(
            v_exception_id
        );

    EXCEPTION
        WHEN raise_exception THEN

            IF SQLERRM = 'OCCURRENCE_IS_LOCKED' THEN
                v_protected := true;
            ELSE
                RAISE;
            END IF;

    END;

    INSERT INTO exception_test_results
    VALUES (
        '14 - Locked occurrence protection',
        1,
        CASE WHEN v_protected THEN 1 ELSE 0 END
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_occurrence.id
      AND status = 'scheduled'
      AND is_locked = true;

    INSERT INTO exception_test_results
    VALUES (
        '15 - Locked occurrence unchanged',
        1,
        v_count
    );


    -- =================================================
    -- VERIFY APPLIED EXCEPTION TRACKING
    -- =================================================

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_exceptions
    WHERE recurrence_rule_id = v_rule_id
      AND applied_at IS NOT NULL
      AND occurrence_id IS NOT NULL;

    INSERT INTO exception_test_results
    VALUES (
        '16 - Applied exception tracking',
        3,
        v_count
    );


    -- =================================================
    -- VERIFY SERIES INTEGRITY
    -- =================================================

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND is_modified = false;

    INSERT INTO exception_test_results
    VALUES (
        '17 - Unmodified occurrences',
        4,
        v_count
    );


    -- =================================================
    -- REGENERATE ORIGINAL SERIES
    -- =================================================

    PERFORM public.generate_recurrence_occurrences(
        v_rule_id,
        DATE '2030-06-01',
        DATE '2030-06-07'
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO exception_test_results
    VALUES (
        '18 - Total occurrences after regeneration',
        7,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'cancelled';

    INSERT INTO exception_test_results
    VALUES (
        '19 - Cancellation preserved',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'skipped';

    INSERT INTO exception_test_results
    VALUES (
        '20 - Skipped occurrence preserved',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-04'
      AND scheduled_date = DATE '2030-06-10'
      AND reschedule_count = 1;

    INSERT INTO exception_test_results
    VALUES (
        '21 - Rescheduled occurrence preserved',
        1,
        v_count
    );

    SELECT count(DISTINCT occurrence_key)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO exception_test_results
    VALUES (
        '22 - Unique occurrence identities',
        7,
        v_count
    );

END;
$$;


-- =====================================================
-- DISPLAY RESULTS
-- =====================================================

RESET ROLE;

SELECT
    verification,
    expected,
    actual,
    CASE
        WHEN expected = actual THEN 'PASS'
        ELSE 'FAIL'
    END AS result
FROM exception_test_results
ORDER BY verification;


-- =====================================================
-- REMOVE TEMPORARY TEST DATA
-- =====================================================

ROLLBACK;
