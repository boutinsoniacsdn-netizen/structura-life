-- ============================================================
-- STRUCTURA LIFE
-- Automatic Task Completion History
-- ============================================================

BEGIN;

-- ============================================================
-- 01. AUTOMATIC TASK HISTORY
-- ============================================================

CREATE OR REPLACE FUNCTION public.record_automatic_task_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN

    IF NEW.status NOT IN (
        'completed',
        'cancelled',
        'missed'
    ) THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN

        IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
            RETURN NEW;
        END IF;

    END IF;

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
        finished_at,
        notes
    )
    VALUES (
        NEW.workspace_id,
        NEW.id,
        'task',
        NEW.title,
        NEW.description,
        NEW.status,
        CASE
            WHEN NEW.status = 'completed' THEN 100
            ELSE 0
        END,
        NEW.estimated_minutes,
        NEW.actual_minutes,
        NEW.active_minutes,
        NEW.passive_minutes,
        NEW.physical_effort,
        NEW.mental_effort,
        COALESCE(NEW.completed_at, now()),
        NEW.notes
    );

    RETURN NEW;

END;
$function$;


-- ============================================================
-- 02. AUTOMATIC OCCURRENCE HISTORY
-- ============================================================

CREATE OR REPLACE FUNCTION public.record_automatic_occurrence_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE

    v_rule public.recurrence_rules%ROWTYPE;

    v_task public.tasks%ROWTYPE;

    v_scheduled_at timestamptz;

BEGIN

    IF NEW.status NOT IN (
        'completed',
        'cancelled',
        'missed',
        'skipped'
    ) THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN

        IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
            RETURN NEW;
        END IF;

    END IF;

    -- Retrieve recurrence rule.

    SELECT r.*
    INTO v_rule
    FROM public.recurrence_rules AS r
    WHERE r.id = NEW.recurrence_rule_id
      AND r.workspace_id = NEW.workspace_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'HISTORY_RECURRENCE_RULE_NOT_FOUND';
    END IF;

    -- Retrieve optional source task.

    IF v_rule.task_id IS NOT NULL THEN

        SELECT t.*
        INTO v_task
        FROM public.tasks AS t
        WHERE t.id = v_rule.task_id
          AND t.workspace_id = NEW.workspace_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'HISTORY_SOURCE_TASK_NOT_FOUND';
        END IF;

    END IF;

    -- Determine scheduled timestamp.

    v_scheduled_at := NEW.starts_at;

    IF v_scheduled_at IS NULL
       AND NEW.scheduled_time IS NOT NULL THEN

        v_scheduled_at := (
            NEW.scheduled_date + NEW.scheduled_time
        ) AT TIME ZONE NEW.timezone;

    END IF;

    -- Save independent occurrence history.

    INSERT INTO public.task_completion_history (
        workspace_id,
        task_id,
        recurrence_rule_id,
        occurrence_id,
        calendar_event_id,
        source_type,
        title,
        description,
        final_status,
        completion_percentage,
        scheduled_at,
        finished_at,
        estimated_minutes,
        actual_minutes,
        physical_effort,
        mental_effort,
        reschedule_count,
        notes
    )
    VALUES (
        NEW.workspace_id,
        v_rule.task_id,
        NEW.recurrence_rule_id,
        NEW.id,
        NEW.calendar_event_id,
        'occurrence',
        NEW.title,
        NEW.description,
        NEW.status,
        CASE
            WHEN NEW.status = 'completed' THEN 100
            ELSE 0
        END,
        v_scheduled_at,
        COALESCE(NEW.completed_at, now()),
        NEW.estimated_minutes,
        NEW.actual_minutes,
        v_task.physical_effort,
        v_task.mental_effort,
        NEW.reschedule_count,
        NEW.notes
    );

    RETURN NEW;

END;
$function$;


-- ============================================================
-- 03. FUNCTION SECURITY
-- ============================================================

REVOKE ALL
ON FUNCTION public.record_automatic_task_history()
FROM PUBLIC, anon, authenticated;

REVOKE ALL
ON FUNCTION public.record_automatic_occurrence_history()
FROM PUBLIC, anon, authenticated;


-- ============================================================
-- 04. TASK HISTORY TRIGGER
-- ============================================================

DROP TRIGGER IF EXISTS tasks_record_automatic_history
ON public.tasks;

CREATE TRIGGER tasks_record_automatic_history
AFTER INSERT OR UPDATE OF status
ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.record_automatic_task_history();


-- ============================================================
-- 05. OCCURRENCE HISTORY TRIGGER
-- ============================================================

DROP TRIGGER IF EXISTS occurrences_record_automatic_history
ON public.recurrence_occurrences;

CREATE TRIGGER occurrences_record_automatic_history
AFTER INSERT OR UPDATE OF status
ON public.recurrence_occurrences
FOR EACH ROW
EXECUTE FUNCTION public.record_automatic_occurrence_history();


COMMIT;

-- ============================================================
-- END OF MIGRATION
-- ============================================================
