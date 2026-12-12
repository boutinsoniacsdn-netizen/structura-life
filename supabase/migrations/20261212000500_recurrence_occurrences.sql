BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.4 - Recurrence Occurrences Foundations
-- =====================================================

-- =====================================================
-- RELATIONSHIP INTEGRITY
-- =====================================================

ALTER TABLE public.recurrence_time_slots
ADD CONSTRAINT recurrence_time_slots_rule_id_unique
UNIQUE (
    workspace_id,
    recurrence_rule_id,
    id
);

ALTER TABLE public.recurrence_windows
ADD CONSTRAINT recurrence_windows_rule_id_unique
UNIQUE (
    workspace_id,
    recurrence_rule_id,
    id
);

-- =====================================================
-- RECURRENCE OCCURRENCES TABLE
-- =====================================================

CREATE TABLE public.recurrence_occurrences (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    recurrence_rule_id uuid NOT NULL,

    time_slot_id uuid,

    window_id uuid,

    calendar_event_id uuid,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    occurrence_key text NOT NULL,

    original_date date NOT NULL,

    original_time time without time zone,

    scheduled_date date NOT NULL,

    scheduled_time time without time zone,

    starts_at timestamptz,

    ends_at timestamptz,

    timezone text NOT NULL DEFAULT 'America/Toronto',

    title text NOT NULL,

    description text NOT NULL DEFAULT '',

    notes text NOT NULL DEFAULT '',

    status text NOT NULL DEFAULT 'scheduled',

    generation_mode text NOT NULL DEFAULT 'automatic',

    estimated_minutes integer NOT NULL DEFAULT 0,

    actual_minutes integer,

    is_locked boolean NOT NULL DEFAULT false,

    is_modified boolean NOT NULL DEFAULT false,

    reschedule_count integer NOT NULL DEFAULT 0,

    completed_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT recurrence_occurrences_workspace_id_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT recurrence_occurrences_rule_fk
        FOREIGN KEY (
            workspace_id,
            recurrence_rule_id
        )
        REFERENCES public.recurrence_rules(
            workspace_id,
            id
        )
        ON DELETE RESTRICT,

    CONSTRAINT recurrence_occurrences_slot_fk
        FOREIGN KEY (
            workspace_id,
            recurrence_rule_id,
            time_slot_id
        )
        REFERENCES public.recurrence_time_slots(
            workspace_id,
            recurrence_rule_id,
            id
        )
        ON DELETE SET NULL (time_slot_id),

    CONSTRAINT recurrence_occurrences_window_fk
        FOREIGN KEY (
            workspace_id,
            recurrence_rule_id,
            window_id
        )
        REFERENCES public.recurrence_windows(
            workspace_id,
            recurrence_rule_id,
            id
        )
        ON DELETE SET NULL (window_id),

    CONSTRAINT recurrence_occurrences_event_fk
        FOREIGN KEY (
            workspace_id,
            calendar_event_id
        )
        REFERENCES public.calendar_events(
            workspace_id,
            id
        )
        ON DELETE SET NULL (calendar_event_id),

    -- =================================================
    -- DUPLICATE PREVENTION
    -- =================================================

    CONSTRAINT recurrence_occurrences_key_unique
        UNIQUE (
            workspace_id,
            recurrence_rule_id,
            occurrence_key
        ),

    CONSTRAINT recurrence_occurrences_event_unique
        UNIQUE (
            workspace_id,
            calendar_event_id
        ),

    -- =================================================
    -- VALIDATION
    -- =================================================

    CONSTRAINT recurrence_occurrences_key_check
        CHECK (
            char_length(btrim(occurrence_key))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT recurrence_occurrences_title_check
        CHECK (
            char_length(btrim(title))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT recurrence_occurrences_description_check
        CHECK (
            char_length(description) <= 20000
        ),

    CONSTRAINT recurrence_occurrences_notes_check
        CHECK (
            char_length(notes) <= 20000
        ),

    CONSTRAINT recurrence_occurrences_status_check
        CHECK (
            status IN (
                'pending',
                'scheduled',
                'in_progress',
                'completed',
                'cancelled',
                'postponed',
                'missed',
                'skipped'
            )
        ),

    CONSTRAINT recurrence_occurrences_generation_check
        CHECK (
            generation_mode IN (
                'manual',
                'automatic',
                'adaptive'
            )
        ),

    CONSTRAINT recurrence_occurrences_duration_check
        CHECK (
            estimated_minutes >= 0
            AND (
                actual_minutes IS NULL
                OR actual_minutes >= 0
            )
        ),

    CONSTRAINT recurrence_occurrences_dates_check
        CHECK (
            (
                starts_at IS NULL
                AND ends_at IS NULL
            )
            OR
            (
                starts_at IS NOT NULL
                AND ends_at IS NOT NULL
                AND ends_at > starts_at
                AND scheduled_time IS NOT NULL
            )
        ),

    CONSTRAINT recurrence_occurrences_reschedule_check
        CHECK (
            reschedule_count >= 0
        ),

    CONSTRAINT recurrence_occurrences_completion_check
        CHECK (
            (
                status = 'completed'
                AND completed_at IS NOT NULL
            )
            OR
            (
                status <> 'completed'
                AND completed_at IS NULL
            )
        )

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX recurrence_occurrences_workspace_idx
    ON public.recurrence_occurrences(workspace_id);

CREATE INDEX recurrence_occurrences_rule_idx
    ON public.recurrence_occurrences(
        workspace_id,
        recurrence_rule_id
    );

CREATE INDEX recurrence_occurrences_slot_idx
    ON public.recurrence_occurrences(
        workspace_id,
        recurrence_rule_id,
        time_slot_id
    );

CREATE INDEX recurrence_occurrences_window_idx
    ON public.recurrence_occurrences(
        workspace_id,
        recurrence_rule_id,
        window_id
    );

CREATE INDEX recurrence_occurrences_date_idx
    ON public.recurrence_occurrences(
        workspace_id,
        scheduled_date
    );

CREATE INDEX recurrence_occurrences_original_date_idx
    ON public.recurrence_occurrences(
        workspace_id,
        original_date
    );

CREATE INDEX recurrence_occurrences_status_idx
    ON public.recurrence_occurrences(
        workspace_id,
        status
    );

CREATE INDEX recurrence_occurrences_start_idx
    ON public.recurrence_occurrences(
        workspace_id,
        starts_at
    );

CREATE INDEX recurrence_occurrences_created_by_idx
    ON public.recurrence_occurrences(created_by);

CREATE INDEX recurrence_occurrences_completed_idx
    ON public.recurrence_occurrences(
        workspace_id,
        recurrence_rule_id,
        completed_at
    )
    WHERE status = 'completed';

-- =====================================================
-- AUTOMATIC OCCURRENCE MANAGEMENT
-- =====================================================

CREATE FUNCTION public.manage_recurrence_occurrence()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    -- Completion management

    IF NEW.status = 'completed' THEN

        IF TG_OP = 'INSERT' THEN

            NEW.completed_at := now();

        ELSIF OLD.status <> 'completed' THEN

            NEW.completed_at := now();

        ELSE

            NEW.completed_at :=
                COALESCE(OLD.completed_at, now());

        END IF;

    ELSE

        NEW.completed_at := NULL;

    END IF;

    -- Rescheduling management

    IF TG_OP = 'UPDATE' THEN

        IF NEW.scheduled_date
            IS DISTINCT FROM OLD.scheduled_date

        OR NEW.scheduled_time
            IS DISTINCT FROM OLD.scheduled_time

        OR NEW.starts_at
            IS DISTINCT FROM OLD.starts_at

        OR NEW.ends_at
            IS DISTINCT FROM OLD.ends_at

        THEN

            NEW.reschedule_count :=
                OLD.reschedule_count + 1;

            NEW.is_modified := true;

        END IF;

    END IF;

    RETURN NEW;

END;
$$;

REVOKE ALL
ON FUNCTION public.manage_recurrence_occurrence()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER recurrence_occurrences_manage
BEFORE INSERT OR UPDATE
ON public.recurrence_occurrences
FOR EACH ROW
EXECUTE FUNCTION public.manage_recurrence_occurrence();

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER recurrence_occurrences_set_updated_at
BEFORE UPDATE ON public.recurrence_occurrences
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.recurrence_occurrences
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY recurrence_occurrences_select_owner
ON public.recurrence_occurrences
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_occurrences.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY recurrence_occurrences_insert_owner
ON public.recurrence_occurrences
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_occurrences.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY recurrence_occurrences_update_owner
ON public.recurrence_occurrences
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_occurrences.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_occurrences.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY recurrence_occurrences_delete_owner
ON public.recurrence_occurrences
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_occurrences.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.recurrence_occurrences
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.recurrence_occurrences
TO authenticated;

GRANT INSERT (
    workspace_id,
    recurrence_rule_id,
    time_slot_id,
    window_id,
    calendar_event_id,
    occurrence_key,
    original_date,
    original_time,
    scheduled_date,
    scheduled_time,
    starts_at,
    ends_at,
    timezone,
    title,
    description,
    notes,
    status,
    generation_mode,
    estimated_minutes,
    actual_minutes,
    is_locked
)
ON TABLE public.recurrence_occurrences
TO authenticated;

GRANT UPDATE (
    calendar_event_id,
    scheduled_date,
    scheduled_time,
    starts_at,
    ends_at,
    timezone,
    title,
    description,
    notes,
    status,
    estimated_minutes,
    actual_minutes,
    is_locked,
    is_modified
)
ON TABLE public.recurrence_occurrences
TO authenticated;

COMMIT;
