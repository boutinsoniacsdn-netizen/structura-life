BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.8 - Calendar Events Foundations
-- =====================================================

-- =====================================================
-- WORKSPACE RELATIONSHIP INTEGRITY
-- =====================================================

ALTER TABLE public.calendars
ADD CONSTRAINT calendars_workspace_id_unique
UNIQUE (workspace_id, id);

-- =====================================================
-- CALENDAR EVENTS TABLE
-- =====================================================

CREATE TABLE public.calendar_events (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    calendar_id uuid NOT NULL,

    category_id uuid,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    title text NOT NULL,

    description text NOT NULL DEFAULT '',

    notes text NOT NULL DEFAULT '',

    location text NOT NULL DEFAULT '',

    event_type text NOT NULL DEFAULT 'event',

    color text,

    icon text NOT NULL DEFAULT '📅',

    timezone text NOT NULL DEFAULT 'America/Toronto',

    starts_at timestamptz,

    ends_at timestamptz,

    start_date date,

    end_date date,

    all_day boolean NOT NULL DEFAULT false,

    status text NOT NULL DEFAULT 'scheduled',

    priority text NOT NULL DEFAULT 'normal',

    scheduling_mode text NOT NULL DEFAULT 'manual',

    is_locked boolean NOT NULL DEFAULT false,

    preparation_minutes integer NOT NULL DEFAULT 0,

    travel_before_minutes integer NOT NULL DEFAULT 0,

    travel_after_minutes integer NOT NULL DEFAULT 0,

    completed_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT calendar_events_calendar_fk
        FOREIGN KEY (workspace_id, calendar_id)
        REFERENCES public.calendars(workspace_id, id)
        ON DELETE RESTRICT,

    CONSTRAINT calendar_events_category_fk
        FOREIGN KEY (workspace_id, category_id)
        REFERENCES public.calendar_categories(
            workspace_id,
            id
        )
        ON DELETE SET NULL (category_id),

    CONSTRAINT calendar_events_workspace_id_unique
        UNIQUE (workspace_id, id),

    -- =================================================
    -- VALIDATION CONSTRAINTS
    -- =================================================

    CONSTRAINT calendar_events_title_check
        CHECK (
            char_length(btrim(title))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT calendar_events_description_check
        CHECK (
            char_length(description) <= 20000
        ),

    CONSTRAINT calendar_events_notes_check
        CHECK (
            char_length(notes) <= 20000
        ),

    CONSTRAINT calendar_events_location_check
        CHECK (
            char_length(location) <= 1000
        ),

    CONSTRAINT calendar_events_color_check
        CHECK (
            color IS NULL
            OR color ~ '^#[0-9A-Fa-f]{6}$'
        ),

    CONSTRAINT calendar_events_type_check
        CHECK (
            event_type IN (
                'event',
                'appointment',
                'task',
                'routine',
                'meal',
                'snack',
                'animal_care',
                'reminder',
                'work',
                'rest',
                'custom'
            )
        ),

    CONSTRAINT calendar_events_status_check
        CHECK (
            status IN (
                'scheduled',
                'in_progress',
                'completed',
                'cancelled',
                'postponed',
                'missed'
            )
        ),

    CONSTRAINT calendar_events_priority_check
        CHECK (
            priority IN (
                'low',
                'normal',
                'high',
                'urgent',
                'essential'
            )
        ),

    CONSTRAINT calendar_events_scheduling_mode_check
        CHECK (
            scheduling_mode IN (
                'manual',
                'automatic',
                'adaptive'
            )
        ),

    CONSTRAINT calendar_events_preparation_check
        CHECK (
            preparation_minutes >= 0
        ),

    CONSTRAINT calendar_events_travel_before_check
        CHECK (
            travel_before_minutes >= 0
        ),

    CONSTRAINT calendar_events_travel_after_check
        CHECK (
            travel_after_minutes >= 0
        ),

    CONSTRAINT calendar_events_dates_check
        CHECK (
            (
                all_day = true
                AND start_date IS NOT NULL
                AND end_date IS NOT NULL
                AND end_date > start_date
                AND starts_at IS NULL
                AND ends_at IS NULL
            )
            OR
            (
                all_day = false
                AND starts_at IS NOT NULL
                AND ends_at IS NOT NULL
                AND ends_at > starts_at
                AND start_date IS NULL
                AND end_date IS NULL
            )
        ),

    CONSTRAINT calendar_events_completion_check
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

CREATE INDEX calendar_events_workspace_idx
    ON public.calendar_events(workspace_id);

CREATE INDEX calendar_events_calendar_idx
    ON public.calendar_events(
        workspace_id,
        calendar_id
    );

CREATE INDEX calendar_events_category_idx
    ON public.calendar_events(
        workspace_id,
        category_id
    );

CREATE INDEX calendar_events_start_idx
    ON public.calendar_events(
        workspace_id,
        starts_at
    )
    WHERE all_day = false;

CREATE INDEX calendar_events_end_idx
    ON public.calendar_events(
        workspace_id,
        ends_at
    )
    WHERE all_day = false;

CREATE INDEX calendar_events_all_day_start_idx
    ON public.calendar_events(
        workspace_id,
        start_date
    )
    WHERE all_day = true;

CREATE INDEX calendar_events_all_day_end_idx
    ON public.calendar_events(
        workspace_id,
        end_date
    )
    WHERE all_day = true;

CREATE INDEX calendar_events_status_idx
    ON public.calendar_events(
        workspace_id,
        status
    );

CREATE INDEX calendar_events_type_idx
    ON public.calendar_events(
        workspace_id,
        event_type
    );

CREATE INDEX calendar_events_created_by_idx
    ON public.calendar_events(created_by);

-- =====================================================
-- AUTOMATIC COMPLETION MANAGEMENT
-- =====================================================

CREATE FUNCTION public.manage_calendar_event_completion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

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

    RETURN NEW;

END;
$$;

REVOKE ALL
ON FUNCTION public.manage_calendar_event_completion()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER calendar_events_manage_completion
BEFORE INSERT OR UPDATE
ON public.calendar_events
FOR EACH ROW
EXECUTE FUNCTION
    public.manage_calendar_event_completion();

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER calendar_events_set_updated_at
BEFORE UPDATE ON public.calendar_events
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.calendar_events
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY calendar_events_select_owner
ON public.calendar_events
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = calendar_events.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY calendar_events_insert_owner
ON public.calendar_events
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = calendar_events.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY calendar_events_update_owner
ON public.calendar_events
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = calendar_events.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = calendar_events.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY calendar_events_delete_owner
ON public.calendar_events
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = calendar_events.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.calendar_events
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.calendar_events
TO authenticated;

GRANT INSERT (
    workspace_id,
    calendar_id,
    category_id,
    title,
    description,
    notes,
    location,
    event_type,
    color,
    icon,
    timezone,
    starts_at,
    ends_at,
    start_date,
    end_date,
    all_day,
    status,
    priority,
    scheduling_mode,
    is_locked,
    preparation_minutes,
    travel_before_minutes,
    travel_after_minutes
)
ON TABLE public.calendar_events
TO authenticated;

GRANT UPDATE (
    calendar_id,
    category_id,
    title,
    description,
    notes,
    location,
    event_type,
    color,
    icon,
    timezone,
    starts_at,
    ends_at,
    start_date,
    end_date,
    all_day,
    status,
    priority,
    scheduling_mode,
    is_locked,
    preparation_minutes,
    travel_before_minutes,
    travel_after_minutes
)
ON TABLE public.calendar_events
TO authenticated;

COMMIT;
