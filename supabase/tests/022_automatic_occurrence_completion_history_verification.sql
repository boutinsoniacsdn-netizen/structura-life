BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.11.4.12
-- Automatic Occurrence Completion History Verification
-- =====================================================

CREATE TEMP TABLE occurrence_history_test_results (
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
ON TABLE occurrence_history_test_results
TO authenticated;

SET LOCAL ROLE authenticated;


-- =====================================================
-- EXECUTE AUTOMATIC OCCURRENCE HISTORY TESTS
-- =====================================================

DO $$
DECLARE

    v_workspace_id uuid;

    v_task_id uuid;
    v_rule_id uuid;

    v_first_id uuid;
    v_second_id uuid;
    v_third_id uuid;

    v_count integer;

BEGIN

    v_workspace_id :=
        current_setting(
            'structura.test_workspace_id'
        )::uuid;


    -- =================================================
    -- CREATE TEMPORARY TASK
    -- =================================================

    INSERT INTO public.tasks (
        workspace_id,
        title,
        description,
        estimated_minutes
    )
    VALUES (
        v_workspace_id,
        'TEST 022 - Daily routine',
        'Automatic occurrence history verification',
        30
    )
    RETURNING id INTO v_task_id;


    -- =================================================
    -- CREATE RECURRENCE RULE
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
        'TEST 022 - Daily recurrence',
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

    INSERT INTO occurrence_history_test_results
    VALUES (
        '01 - Generated occurrences',
        7,
        v_count
    );


    -- =================================================
    -- IDENTIFY INDIVIDUAL OCCURRENCES
    -- =================================================

    SELECT id
    INTO STRICT v_first_id
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-01';

    SELECT id
    INTO STRICT v_second_id
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-02';

    SELECT id
    INTO STRICT v_third_id
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND original_date = DATE '2030-06-03';


    -- =================================================
    -- VERIFY NO INITIAL HISTORY
    -- =================================================

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '02 - No initial completion history',
        0,
        v_count
    );


    -- =================================================
    -- COMPLETE FIRST OCCURRENCE
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'completed'
    WHERE id = v_first_id;

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_first_id
      AND status = 'completed';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '03 - First occurrence completed',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '04 - Automatic history creation',
        1,
        v_count
    );


    -- =================================================
    -- VERIFY OTHER OCCURRENCES REMAIN SCHEDULED
    -- =================================================

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'scheduled';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '05 - Other occurrences remain scheduled',
        6,
        v_count
    );


    -- =================================================
    -- PREVENT DUPLICATE HISTORY
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'completed'
    WHERE id = v_first_id;

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '06 - Repeated completion creates no duplicate',
        1,
        v_count
    );


    -- =================================================
    -- REOPEN FIRST OCCURRENCE
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'scheduled'
    WHERE id = v_first_id;

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_first_id
      AND status = 'scheduled';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '07 - Occurrence reopened',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '08 - Previous history preserved',
        1,
        v_count
    );


    -- =================================================
    -- COMPLETE FIRST OCCURRENCE AGAIN
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'completed'
    WHERE id = v_first_id;

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '09 - Second completion recorded',
        2,
        v_count
    );


    -- =================================================
    -- COMPLETE SECOND OCCURRENCE
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'completed'
    WHERE id = v_second_id;

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '10 - Independent occurrence history',
        3,
        v_count
    );


    -- =================================================
    -- CANCEL THIRD OCCURRENCE
    -- =================================================

    UPDATE public.recurrence_occurrences
    SET status = 'cancelled'
    WHERE id = v_third_id;

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE id = v_third_id
      AND status = 'cancelled';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '11 - Third occurrence cancelled',
        1,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '12 - Cancellation automatically recorded',
        4,
        v_count
    );


    -- =================================================
    -- VERIFY FINAL SERIES INTEGRITY
    -- =================================================

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'completed';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '13 - Completed occurrences',
        2,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'scheduled';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '14 - Remaining scheduled occurrences',
        4,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '15 - Original series preserved',
        7,
        v_count
    );


    -- =================================================
    -- REGENERATE SERIES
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

    INSERT INTO occurrence_history_test_results
    VALUES (
        '16 - Regeneration creates no duplicate',
        7,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO occurrence_history_test_results
    VALUES (
        '17 - Regeneration preserves history',
        4,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'completed';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '18 - Completed occurrences preserved',
        2,
        v_count
    );

    SELECT count(*)
    INTO v_count
    FROM public.recurrence_occurrences
    WHERE recurrence_rule_id = v_rule_id
      AND status = 'cancelled';

    INSERT INTO occurrence_history_test_results
    VALUES (
        '19 - Cancelled occurrence preserved',
        1,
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
FROM occurrence_history_test_results
ORDER BY verification;


-- =====================================================
-- REMOVE TEMPORARY TEST DATA
-- =====================================================

ROLLBACK;
