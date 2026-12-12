-- ============================================================
-- STRUCTURA LIFE
-- 020 - Task Completion History Verification
-- ============================================================

BEGIN;

CREATE TEMP TABLE completion_test_results (
    verification text,
    expected integer,
    actual integer
) ON COMMIT DROP;

GRANT INSERT, SELECT
ON completion_test_results
TO authenticated;

-- Select an existing test workspace.

DO $$
DECLARE
    v_user_id uuid;
    v_workspace_id uuid;
BEGIN
    SELECT
        owner_id,
        id
    INTO
        v_user_id,
        v_workspace_id
    FROM public.workspaces
    WHERE workspace_type = 'personal'
    ORDER BY created_at
    LIMIT 1;

    IF v_workspace_id IS NULL THEN
        RAISE EXCEPTION 'TEST_WORKSPACE_REQUIRED';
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

DO $$
DECLARE
    v_workspace_id uuid;
    v_task_id uuid;
    v_history_id uuid;
    v_completed_at timestamptz;
    v_actual integer;
BEGIN

    v_workspace_id :=
        current_setting(
            'structura.test_workspace_id'
        )::uuid;

    -- ========================================================
    -- 01. Create a test task
    -- ========================================================

    INSERT INTO public.tasks (
        workspace_id,
        title,
        description,
        estimated_minutes,
        active_minutes,
        passive_minutes,
        physical_effort,
        mental_effort,
        status
    )
    VALUES (
        v_workspace_id,
        'TEST 020 - Laundry',
        'Task completion history verification',
        100,
        20,
        80,
        2,
        1,
        'pending'
    )
    RETURNING id INTO v_task_id;

    SELECT count(*)::integer
    INTO v_actual
    FROM public.tasks
    WHERE id = v_task_id
      AND status = 'pending'
      AND completed_at IS NULL;

    INSERT INTO completion_test_results
    VALUES ('01 - Pending task created', 1, v_actual);

    -- ========================================================
    -- 02. Complete the task
    -- ========================================================

    UPDATE public.tasks
    SET
        status = 'completed',
        actual_minutes = 110
    WHERE id = v_task_id;

    SELECT completed_at
    INTO v_completed_at
    FROM public.tasks
    WHERE id = v_task_id;

    SELECT count(*)::integer
    INTO v_actual
    FROM public.tasks
    WHERE id = v_task_id
      AND status = 'completed'
      AND completed_at IS NOT NULL;

    INSERT INTO completion_test_results
    VALUES ('02 - Automatic completion timestamp', 1, v_actual);

    -- ========================================================
    -- 03. Record completion history
    -- ========================================================

    INSERT INTO public.task_completion_history (
        workspace_id,
        task_id,
        source_type,
        title,
        description,
        final_status,
        completion_percentage,
        estimated_minutes,
        actual_minutes,
        active_minutes,
        passive_minutes,
        physical_effort,
        mental_effort,
        energy_before,
        energy_after,
        started_at,
        finished_at,
        notes
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        'task',
        'TEST 020 - Laundry',
        'Completed laundry task',
        'completed',
        100,
        100,
        110,
        25,
        85,
        2,
        1,
        80,
        65,
        v_completed_at - interval '110 minutes',
        v_completed_at,
        'Completion history test'
    )
    RETURNING id INTO v_history_id;

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id;

    INSERT INTO completion_test_results
    VALUES ('03 - History record created', 1, v_actual);

    -- ========================================================
    -- 04. Verify stored information
    -- ========================================================

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND workspace_id = v_workspace_id
      AND task_id = v_task_id
      AND source_type = 'task';

    INSERT INTO completion_test_results
    VALUES ('04 - Correct source association', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND final_status = 'completed'
      AND completion_percentage = 100;

    INSERT INTO completion_test_results
    VALUES ('05 - Correct completion status', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND estimated_minutes = 100
      AND actual_minutes = 110;

    INSERT INTO completion_test_results
    VALUES ('06 - Estimated and actual duration', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND active_minutes = 25
      AND passive_minutes = 85;

    INSERT INTO completion_test_results
    VALUES ('07 - Active and passive duration', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND physical_effort = 2
      AND mental_effort = 1;

    INSERT INTO completion_test_results
    VALUES ('08 - Physical and mental effort', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND energy_before = 80
      AND energy_after = 65;

    INSERT INTO completion_test_results
    VALUES ('09 - Energy tracking', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND finished_at = v_completed_at
      AND recorded_by = auth.uid()
      AND recorded_at IS NOT NULL;

    INSERT INTO completion_test_results
    VALUES ('10 - Recording identity and timestamps', 1, v_actual);

    -- ========================================================
    -- 05. Preserve completion timestamp
    -- ========================================================

    UPDATE public.tasks
    SET notes = 'Updated after completion'
    WHERE id = v_task_id;

    SELECT count(*)::integer
    INTO v_actual
    FROM public.tasks
    WHERE id = v_task_id
      AND completed_at = v_completed_at;

    INSERT INTO completion_test_results
    VALUES ('11 - Completion timestamp preserved', 1, v_actual);

    -- ========================================================
    -- 06. Reopen the task
    -- ========================================================

    UPDATE public.tasks
    SET status = 'pending'
    WHERE id = v_task_id;

    SELECT count(*)::integer
    INTO v_actual
    FROM public.tasks
    WHERE id = v_task_id
      AND status = 'pending'
      AND completed_at IS NULL;

    INSERT INTO completion_test_results
    VALUES ('12 - Reopened task timestamp cleared', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND final_status = 'completed'
      AND finished_at = v_completed_at;

    INSERT INTO completion_test_results
    VALUES ('13 - Previous history preserved', 1, v_actual);

    -- ========================================================
    -- 07. Partial completion
    -- ========================================================

    INSERT INTO public.task_completion_history (
        workspace_id,
        task_id,
        source_type,
        title,
        final_status,
        completion_percentage,
        actual_minutes
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        'task',
        'TEST 020 - Partial laundry',
        'partial',
        50,
        55
    );

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND final_status = 'partial'
      AND completion_percentage = 50;

    INSERT INTO completion_test_results
    VALUES ('14 - Partial completion recorded', 1, v_actual);

    -- ========================================================
    -- 08. Cancelled task history
    -- ========================================================

    INSERT INTO public.task_completion_history (
        workspace_id,
        task_id,
        source_type,
        title,
        final_status,
        completion_percentage
    )
    VALUES (
        v_workspace_id,
        v_task_id,
        'task',
        'TEST 020 - Cancelled laundry',
        'cancelled',
        0
    );

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND final_status = 'cancelled'
      AND completion_percentage = 0;

    INSERT INTO completion_test_results
    VALUES ('15 - Cancellation recorded', 1, v_actual);

    -- ========================================================
    -- 09. Reject invalid completion percentage
    -- ========================================================

    v_actual := 0;

    BEGIN
        INSERT INTO public.task_completion_history (
            workspace_id,
            task_id,
            source_type,
            title,
            final_status,
            completion_percentage,
            finished_at
        )
        VALUES (
            v_workspace_id,
            v_task_id,
            'task',
            'TEST 020 - Invalid completion',
            'completed',
            50,
            now()
        );

    EXCEPTION
        WHEN check_violation THEN
            v_actual := 1;
    END;

    INSERT INTO completion_test_results
    VALUES ('16 - Invalid completion rejected', 1, v_actual);

    -- ========================================================
    -- 10. Reject invalid energy level
    -- ========================================================

    v_actual := 0;

    BEGIN
        INSERT INTO public.task_completion_history (
            workspace_id,
            task_id,
            source_type,
            title,
            final_status,
            completion_percentage,
            finished_at,
            energy_before
        )
        VALUES (
            v_workspace_id,
            v_task_id,
            'task',
            'TEST 020 - Invalid energy',
            'completed',
            100,
            now(),
            101
        );

    EXCEPTION
        WHEN check_violation THEN
            v_actual := 1;
    END;

    INSERT INTO completion_test_results
    VALUES ('17 - Invalid energy rejected', 1, v_actual);

    -- ========================================================
    -- 11. Reject missing source
    -- ========================================================

    v_actual := 0;

    BEGIN
        INSERT INTO public.task_completion_history (
            workspace_id,
            source_type,
            title,
            final_status,
            completion_percentage,
            finished_at
        )
        VALUES (
            v_workspace_id,
            'task',
            'TEST 020 - Missing task source',
            'completed',
            100,
            now()
        );

    EXCEPTION
        WHEN raise_exception THEN
            IF SQLERRM = 'HISTORY_TASK_REQUIRED' THEN
                v_actual := 1;
            ELSE
                RAISE;
            END IF;
    END;

    INSERT INTO completion_test_results
    VALUES ('18 - Missing task source rejected', 1, v_actual);

    -- ========================================================
    -- 12. Protect historical records
    -- ========================================================

    v_actual := 0;

    BEGIN
        UPDATE public.task_completion_history
        SET actual_minutes = 999
        WHERE id = v_history_id;

    EXCEPTION
        WHEN insufficient_privilege THEN
            v_actual := 1;
    END;

    INSERT INTO completion_test_results
    VALUES ('19 - Direct history modification blocked', 1, v_actual);

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE id = v_history_id
      AND actual_minutes = 110;

    INSERT INTO completion_test_results
    VALUES ('20 - Original history data preserved', 1, v_actual);

    -- ========================================================
    -- 13. Final history count
    -- ========================================================

    SELECT count(*)::integer
    INTO v_actual
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO completion_test_results
    VALUES ('21 - Final history record count', 3, v_actual);

END;
$$;

-- ============================================================
-- RESULTS
-- ============================================================

SELECT
    verification,
    expected,
    actual,
    CASE
        WHEN expected = actual THEN 'PASS'
        ELSE 'FAIL'
    END AS result
FROM completion_test_results
ORDER BY verification;

RESET ROLE;

ROLLBACK;

-- ============================================================
-- END OF TEST 020
-- ============================================================
