BEGIN;

CREATE TEMP TABLE automatic_history_test_results (
    verification text,
    expected integer,
    actual integer
);

GRANT SELECT, INSERT
ON automatic_history_test_results
TO authenticated;

-- Select an existing personal workspace.

SELECT set_config(
    'request.jwt.claim.sub',
    (
        SELECT owner_id::text
        FROM public.workspaces
        WHERE workspace_type = 'personal'
        ORDER BY created_at
        LIMIT 1
    ),
    true
);

SET LOCAL ROLE authenticated;

DO $test$
DECLARE
    v_workspace_id uuid;
    v_task_id uuid;
    v_count integer;
BEGIN

    SELECT id
    INTO v_workspace_id
    FROM public.workspaces
    WHERE owner_id = auth.uid()
      AND workspace_type = 'personal';

    IF v_workspace_id IS NULL THEN
        RAISE EXCEPTION 'TEST_WORKSPACE_NOT_FOUND';
    END IF;

    -- 01. Create pending task.

    INSERT INTO public.tasks (
        workspace_id,
        title,
        description,
        status,
        estimated_minutes,
        active_minutes,
        passive_minutes,
        physical_effort,
        mental_effort
    )
    VALUES (
        v_workspace_id,
        'Automatic history test',
        'Temporary verification task',
        'pending',
        60,
        20,
        40,
        3,
        2
    )
    RETURNING id INTO v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO automatic_history_test_results
    VALUES ('01 - Pending task has no history', 0, v_count);

    -- 02. Complete task.

    UPDATE public.tasks
    SET status = 'completed',
        actual_minutes = 55
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO automatic_history_test_results
    VALUES ('02 - Automatic history creation', 1, v_count);

    -- 03. Verify completion status.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND final_status = 'completed'
      AND completion_percentage = 100
      AND finished_at IS NOT NULL;

    INSERT INTO automatic_history_test_results
    VALUES ('03 - Correct completion information', 1, v_count);

    -- 04. Verify source association.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND workspace_id = v_workspace_id
      AND source_type = 'task';

    INSERT INTO automatic_history_test_results
    VALUES ('04 - Correct source association', 1, v_count);

    -- 05. Verify duration.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND estimated_minutes = 60
      AND actual_minutes = 55
      AND active_minutes = 20
      AND passive_minutes = 40;

    INSERT INTO automatic_history_test_results
    VALUES ('05 - Duration information preserved', 1, v_count);

    -- 06. Verify effort.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND physical_effort = 3
      AND mental_effort = 2;

    INSERT INTO automatic_history_test_results
    VALUES ('06 - Effort information preserved', 1, v_count);

    -- 07. Verify recording identity.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND recorded_by = auth.uid()
      AND recorded_at IS NOT NULL;

    INSERT INTO automatic_history_test_results
    VALUES ('07 - Correct recording identity', 1, v_count);

    -- 08. Modify completed task.

    UPDATE public.tasks
    SET title = 'Modified automatic history test'
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO automatic_history_test_results
    VALUES ('08 - Modification creates no duplicate', 1, v_count);

    -- 09. Repeat completed status.

    UPDATE public.tasks
    SET status = 'completed'
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO automatic_history_test_results
    VALUES ('09 - Repeated status creates no duplicate', 1, v_count);

    -- 10. Verify historical snapshot.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND title = 'Automatic history test';

    INSERT INTO automatic_history_test_results
    VALUES ('10 - Original historical snapshot preserved', 1, v_count);

    -- 11. Reopen task.

    UPDATE public.tasks
    SET status = 'pending'
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO automatic_history_test_results
    VALUES ('11 - Reopening preserves history', 1, v_count);

    -- 12. Verify cleared completion timestamp.

    SELECT count(*) INTO v_count
    FROM public.tasks
    WHERE id = v_task_id
      AND completed_at IS NULL;

    INSERT INTO automatic_history_test_results
    VALUES ('12 - Reopened completion timestamp cleared', 1, v_count);

    -- 13. Complete again.

    UPDATE public.tasks
    SET status = 'completed',
        actual_minutes = 50
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND final_status = 'completed';

    INSERT INTO automatic_history_test_results
    VALUES ('13 - Second completion recorded', 2, v_count);

    -- 14. Cancel task.

    UPDATE public.tasks
    SET status = 'pending'
    WHERE id = v_task_id;

    UPDATE public.tasks
    SET status = 'cancelled'
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND final_status = 'cancelled'
      AND completion_percentage = 0;

    INSERT INTO automatic_history_test_results
    VALUES ('14 - Cancellation automatically recorded', 1, v_count);

    -- 15. Record missed task.

    UPDATE public.tasks
    SET status = 'pending'
    WHERE id = v_task_id;

    UPDATE public.tasks
    SET status = 'missed'
    WHERE id = v_task_id;

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id
      AND final_status = 'missed'
      AND completion_percentage = 0;

    INSERT INTO automatic_history_test_results
    VALUES ('15 - Missed task automatically recorded', 1, v_count);

    -- 16. Verify total history.

    SELECT count(*) INTO v_count
    FROM public.task_completion_history
    WHERE task_id = v_task_id;

    INSERT INTO automatic_history_test_results
    VALUES ('16 - Final history record count', 4, v_count);

END;
$test$;

SELECT
    verification,
    expected,
    actual,
    CASE
        WHEN expected = actual THEN 'PASS'
        ELSE 'FAIL'
    END AS result
FROM automatic_history_test_results
ORDER BY verification;

RESET ROLE;

ROLLBACK;
