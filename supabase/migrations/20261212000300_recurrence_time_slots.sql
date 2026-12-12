BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.2 - Recurrence Time Slots
-- =====================================================

CREATE TABLE public.recurrence_time_slots (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    recurrence_rule_id uuid NOT NULL,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    label text NOT NULL DEFAULT '',

    preferred_time time without time zone NOT NULL,

    earliest_time time without time zone,

    latest_time time without time zone,

    duration_minutes integer,

    weekdays smallint[] NOT NULL DEFAULT '{}',

    scheduling_mode text NOT NULL DEFAULT 'fixed',

    reminder_enabled boolean NOT NULL DEFAULT false,

    reminder_minutes_before integer NOT NULL DEFAULT 0,

    is_active boolean NOT NULL DEFAULT true,

    sort_order integer NOT NULL DEFAULT 0,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT recurrence_time_slots_workspace_id_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT recurrence_time_slots_rule_fk
        FOREIGN KEY (
            workspace_id,
            recurrence_rule_id
        )
        REFERENCES public.recurrence_rules(
            workspace_id,
            id
        )
        ON DELETE CASCADE,

    -- =================================================
    -- VALIDATION
    -- =================================================

    CONSTRAINT recurrence_time_slots_label_check
        CHECK (
            char_length(label) <= 250
        ),

    CONSTRAINT recurrence_time_slots_duration_check
        CHECK (
            duration_minutes IS NULL
            OR duration_minutes > 0
        ),

    CONSTRAINT recurrence_time_slots_weekdays_check
        CHECK (
            weekdays <@
            ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
            AND array_position(
                weekdays,
                NULL::smallint
            ) IS NULL
        ),

    CONSTRAINT recurrence_time_slots_mode_check
        CHECK (
            scheduling_mode IN (
                'fixed',
                'flexible',
                'adaptive'
            )
        ),

    CONSTRAINT recurrence_time_slots_window_check
        CHECK (
            (
                earliest_time IS NULL
                AND latest_time IS NULL
            )
            OR
            (
                earliest_time IS NOT NULL
                AND latest_time IS NOT NULL
                AND earliest_time <= preferred_time
                AND preferred_time <= latest_time
            )
        ),

    CONSTRAINT recurrence_time_slots_flexible_check
        CHECK (
            scheduling_mode <> 'flexible'
            OR (
                earliest_time IS NOT NULL
                AND latest_time IS NOT NULL
            )
        ),

    CONSTRAINT recurrence_time_slots_reminder_check
        CHECK (
            reminder_minutes_before >= 0
        ),

    CONSTRAINT recurrence_time_slots_sort_order_check
        CHECK (
            sort_order >= 0
        )

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX recurrence_time_slots_workspace_idx
    ON public.recurrence_time_slots(workspace_id);

CREATE INDEX recurrence_time_slots_rule_idx
    ON public.recurrence_time_slots(
        workspace_id,
        recurrence_rule_id,
        sort_order
    );

CREATE INDEX recurrence_time_slots_time_idx
    ON public.recurrence_time_slots(
        workspace_id,
        preferred_time
    );

CREATE INDEX recurrence_time_slots_created_by_idx
    ON public.recurrence_time_slots(created_by);

CREATE INDEX recurrence_time_slots_active_idx
    ON public.recurrence_time_slots(
        workspace_id,
        recurrence_rule_id
    )
    WHERE is_active = true;

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER recurrence_time_slots_set_updated_at
BEFORE UPDATE ON public.recurrence_time_slots
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.recurrence_time_slots
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY recurrence_time_slots_select_owner
ON public.recurrence_time_slots
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_time_slots.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY recurrence_time_slots_insert_owner
ON public.recurrence_time_slots
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_time_slots.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY recurrence_time_slots_update_owner
ON public.recurrence_time_slots
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_time_slots.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_time_slots.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY recurrence_time_slots_delete_owner
ON public.recurrence_time_slots
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_time_slots.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.recurrence_time_slots
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.recurrence_time_slots
TO authenticated;

GRANT INSERT (
    workspace_id,
    recurrence_rule_id,
    label,
    preferred_time,
    earliest_time,
    latest_time,
    duration_minutes,
    weekdays,
    scheduling_mode,
    reminder_enabled,
    reminder_minutes_before,
    is_active,
    sort_order
)
ON TABLE public.recurrence_time_slots
TO authenticated;

GRANT UPDATE (
    label,
    preferred_time,
    earliest_time,
    latest_time,
    duration_minutes,
    weekdays,
    scheduling_mode,
    reminder_enabled,
    reminder_minutes_before,
    is_active,
    sort_order
)
ON TABLE public.recurrence_time_slots
TO authenticated;

COMMIT;
