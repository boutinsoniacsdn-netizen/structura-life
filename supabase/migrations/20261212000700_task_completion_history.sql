BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.6 - Task Completion History
-- =====================================================

CREATE TABLE public.task_completion_history (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    task_id uuid,

    recurrence_rule_id uuid,

    occurrence_id uuid,

    calendar_event_id uuid,

    recorded_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    source_type text NOT NULL,

    title text NOT NULL,

    description text NOT NULL DEFAULT '',

    notes text NOT NULL DEFAULT '',

    final_status text NOT NULL DEFAULT 'completed',

    scheduled_at timestamptz,

    started_at timestamptz,

    finished_at timestamptz,

    estimated_minutes integer,

    actual_minutes integer,

    active_minutes integer,

    passive_minutes integer,

    physical_effort smallint,

    mental_effort smallint,

    energy_before smallint,

    energy_after smallint,

    reschedule_count integer NOT NULL DEFAULT 0,

    completion_percentage integer NOT NULL DEFAULT 100,

    recorded_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT task_completion_history_workspace_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT task_completion_history_task_fk
        FOREIGN KEY (workspace_id, task_id)
        REFERENCES public.tasks(workspace_id, id)
        ON DELETE SET NULL (task_id),

    CONSTRAINT task_completion_history_rule_fk
        FOREIGN KEY (workspace_id, recurrence_rule_id)
        REFERENCES public.recurrence_rules(workspace_id, id)
        ON DELETE SET NULL (recurrence_rule_id),

    CONSTRAINT task_completion_history_occurrence_fk
        FOREIGN KEY (workspace_id, occurrence_id)
        REFERENCES public.recurrence_occurrences(
            workspace_id,
            id
        )
        ON DELETE SET NULL (occurrence_id),

    CONSTRAINT task_completion_history_event_fk
        FOREIGN KEY (workspace_id, calendar_event_id)
        REFERENCES public.calendar_events(workspace_id, id)
        ON DELETE SET NULL (calendar_event_id),

    -- =================================================
    -- VALIDATION
    -- =================================================

    CONSTRAINT task_completion_history_source_check
        CHECK (
            source_type IN (
                'task',
                'occurrence',
                'event',
                'manual'
            )
        ),

    CONSTRAINT task_completion_history_title_check
        CHECK (
            char_length(btrim(title))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT task_completion_history_description_check
        CHECK (
            char_length(description) <= 20000
        ),

    CONSTRAINT task_completion_history_notes_check
        CHECK (
            char_length(notes) <= 20000
        ),

    CONSTRAINT task_completion_history_status_check
        CHECK (
            final_status IN (
                'completed',
                'partial',
                'cancelled',
                'missed',
                'skipped'
            )
        ),

    CONSTRAINT task_completion_history_dates_check
        CHECK (
            started_at IS NULL
            OR finished_at IS NULL
            OR finished_at >= started_at
        ),

    CONSTRAINT task_completion_history_estimated_check
        CHECK (
            estimated_minutes IS NULL
            OR estimated_minutes >= 0
        ),

    CONSTRAINT task_completion_history_actual_check
        CHECK (
            actual_minutes IS NULL
            OR actual_minutes >= 0
        ),

    CONSTRAINT task_completion_history_active_check
        CHECK (
            active_minutes IS NULL
            OR active_minutes >= 0
        ),

    CONSTRAINT task_completion_history_passive_check
        CHECK (
            passive_minutes IS NULL
            OR passive_minutes >= 0
        ),

    CONSTRAINT task_completion_history_physical_check
        CHECK (
            physical_effort IS NULL
            OR physical_effort BETWEEN 0 AND 5
        ),

    CONSTRAINT task_completion_history_mental_check
        CHECK (
            mental_effort IS NULL
            OR mental_effort BETWEEN 0 AND 5
        ),

    CONSTRAINT task_completion_history_energy_before_check
        CHECK (
            energy_before IS NULL
            OR energy_before BETWEEN 0 AND 100
        ),

    CONSTRAINT task_completion_history_energy_after_check
        CHECK (
            energy_after IS NULL
            OR energy_after BETWEEN 0 AND 100
        ),

    CONSTRAINT task_completion_history_reschedule_check
        CHECK (
            reschedule_count >= 0
        ),

    CONSTRAINT task_completion_history_percentage_check
        CHECK (
            completion_percentage BETWEEN 0 AND 100
        ),

    CONSTRAINT task_completion_history_completion_check
        CHECK (
            (
                final_status = 'completed'
                AND completion_percentage = 100
                AND finished_at IS NOT NULL
            )
            OR
            (
                final_status = 'partial'
                AND completion_percentage BETWEEN 1 AND 99
            )
            OR
            (
                final_status IN (
                    'cancelled',
                    'missed',
                    'skipped'
                )
                AND completion_percentage = 0
            )
        )

);

-- =====================================================
-- SOURCE CONSISTENCY VALIDATION
-- =====================================================

CREATE FUNCTION public.validate_task_completion_history()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF NEW.source_type = 'task'
       AND NEW.task_id IS NULL THEN

        RAISE EXCEPTION 'HISTORY_TASK_REQUIRED';

    END IF;

    IF NEW.source_type = 'occurrence'
       AND NEW.occurrence_id IS NULL THEN

        RAISE EXCEPTION 'HISTORY_OCCURRENCE_REQUIRED';

    END IF;

    IF NEW.source_type = 'event'
       AND NEW.calendar_event_id IS NULL THEN

        RAISE EXCEPTION 'HISTORY_EVENT_REQUIRED';

    END IF;

    IF NEW.occurrence_id IS NOT NULL THEN

        IF NOT EXISTS (

            SELECT 1
            FROM public.recurrence_occurrences AS o

            JOIN public.recurrence_rules AS r
              ON r.workspace_id = o.workspace_id
             AND r.id = o.recurrence_rule_id

            WHERE o.workspace_id = NEW.workspace_id
              AND o.id = NEW.occurrence_id

              AND (
                  NEW.recurrence_rule_id IS NULL
                  OR NEW.recurrence_rule_id =
                     o.recurrence_rule_id
              )

              AND (
                  NEW.task_id IS NULL
                  OR NEW.task_id = r.task_id
              )

              AND (
                  NEW.calendar_event_id IS NULL
                  OR NEW.calendar_event_id =
                     o.calendar_event_id
              )

        ) THEN

            RAISE EXCEPTION
                'HISTORY_OCCURRENCE_SOURCE_MISMATCH';

        END IF;

    END IF;

    RETURN NEW;

END;
$$;

REVOKE ALL
ON FUNCTION public.validate_task_completion_history()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER task_completion_history_validate
BEFORE INSERT
ON public.task_completion_history
FOR EACH ROW
EXECUTE FUNCTION
    public.validate_task_completion_history();

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX task_completion_history_workspace_idx
    ON public.task_completion_history(workspace_id);

CREATE INDEX task_completion_history_task_idx
    ON public.task_completion_history(
        workspace_id,
        task_id
    );

CREATE INDEX task_completion_history_rule_idx
    ON public.task_completion_history(
        workspace_id,
        recurrence_rule_id
    );

CREATE INDEX task_completion_history_occurrence_idx
    ON public.task_completion_history(
        workspace_id,
        occurrence_id
    );

CREATE INDEX task_completion_history_event_idx
    ON public.task_completion_history(
        workspace_id,
        calendar_event_id
    );

CREATE INDEX task_completion_history_recorded_by_idx
    ON public.task_completion_history(recorded_by);

CREATE INDEX task_completion_history_recorded_at_idx
    ON public.task_completion_history(
        workspace_id,
        recorded_at DESC
    );

CREATE INDEX task_completion_history_finished_at_idx
    ON public.task_completion_history(
        workspace_id,
        finished_at DESC
    );

CREATE INDEX task_completion_history_status_idx
    ON public.task_completion_history(
        workspace_id,
        final_status
    );

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.task_completion_history
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY task_completion_history_select_owner
ON public.task_completion_history
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = task_completion_history.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY task_completion_history_insert_owner
ON public.task_completion_history
FOR INSERT
TO authenticated
WITH CHECK (
    recorded_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = task_completion_history.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY task_completion_history_delete_owner
ON public.task_completion_history
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = task_completion_history.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.task_completion_history
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.task_completion_history
TO authenticated;

GRANT INSERT (
    workspace_id,
    task_id,
    recurrence_rule_id,
    occurrence_id,
    calendar_event_id,
    source_type,
    title,
    description,
    notes,
    final_status,
    scheduled_at,
    started_at,
    finished_at,
    estimated_minutes,
    actual_minutes,
    active_minutes,
    passive_minutes,
    physical_effort,
    mental_effort,
    energy_before,
    energy_after,
    reschedule_count,
    completion_percentage
)
ON TABLE public.task_completion_history
TO authenticated;

COMMIT;
