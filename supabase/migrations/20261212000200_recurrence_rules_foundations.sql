BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.1 - Recurrence Rules Foundations
-- =====================================================

CREATE TABLE public.recurrence_rules (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    task_id uuid,

    event_id uuid,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    name text NOT NULL,

    description text NOT NULL DEFAULT '',

    frequency text NOT NULL DEFAULT 'daily',

    interval_value integer NOT NULL DEFAULT 1,

    recurrence_basis text NOT NULL DEFAULT 'calendar',

    timezone text NOT NULL DEFAULT 'America/Toronto',

    start_date date NOT NULL DEFAULT CURRENT_DATE,

    end_date date,

    max_occurrences integer,

    weekdays smallint[] NOT NULL DEFAULT '{}',

    month_days smallint[] NOT NULL DEFAULT '{}',

    months smallint[] NOT NULL DEFAULT '{}',

    scheduling_mode text NOT NULL DEFAULT 'automatic',

    missed_occurrence_policy text NOT NULL DEFAULT 'skip',

    is_active boolean NOT NULL DEFAULT true,

    is_paused boolean NOT NULL DEFAULT false,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT recurrence_rules_workspace_id_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT recurrence_rules_task_fk
        FOREIGN KEY (workspace_id, task_id)
        REFERENCES public.tasks(workspace_id, id)
        ON DELETE CASCADE,

    CONSTRAINT recurrence_rules_event_fk
        FOREIGN KEY (workspace_id, event_id)
        REFERENCES public.calendar_events(workspace_id, id)
        ON DELETE CASCADE,

    CONSTRAINT recurrence_rules_target_check
        CHECK (
            num_nonnulls(task_id, event_id) = 1
        ),

    -- =================================================
    -- VALIDATION
    -- =================================================

    CONSTRAINT recurrence_rules_name_check
        CHECK (
            char_length(btrim(name))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT recurrence_rules_description_check
        CHECK (
            char_length(description) <= 20000
        ),

    CONSTRAINT recurrence_rules_frequency_check
        CHECK (
            frequency IN (
                'daily',
                'weekly',
                'monthly',
                'yearly'
            )
        ),

    CONSTRAINT recurrence_rules_interval_check
        CHECK (
            interval_value >= 1
        ),

    CONSTRAINT recurrence_rules_basis_check
        CHECK (
            recurrence_basis IN (
                'calendar',
                'last_completion'
            )
        ),

    CONSTRAINT recurrence_rules_dates_check
        CHECK (
            end_date IS NULL
            OR end_date >= start_date
        ),

    CONSTRAINT recurrence_rules_max_occurrences_check
        CHECK (
            max_occurrences IS NULL
            OR max_occurrences >= 1
        ),

    CONSTRAINT recurrence_rules_weekdays_check
        CHECK (
            weekdays <@
            ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
            AND array_position(
                weekdays,
                NULL::smallint
            ) IS NULL
        ),

    CONSTRAINT recurrence_rules_month_days_check
        CHECK (
            month_days <@
            ARRAY[
                1, 2, 3, 4, 5, 6, 7,
                8, 9, 10, 11, 12, 13, 14,
                15, 16, 17, 18, 19, 20, 21,
                22, 23, 24, 25, 26, 27, 28,
                29, 30, 31
            ]::smallint[]
            AND array_position(
                month_days,
                NULL::smallint
            ) IS NULL
        ),

    CONSTRAINT recurrence_rules_months_check
        CHECK (
            months <@
            ARRAY[
                1, 2, 3, 4, 5, 6,
                7, 8, 9, 10, 11, 12
            ]::smallint[]
            AND array_position(
                months,
                NULL::smallint
            ) IS NULL
        ),

    CONSTRAINT recurrence_rules_scheduling_mode_check
        CHECK (
            scheduling_mode IN (
                'manual',
                'automatic',
                'adaptive'
            )
        ),

    CONSTRAINT recurrence_rules_missed_policy_check
        CHECK (
            missed_occurrence_policy IN (
                'skip',
                'reschedule',
                'keep_pending',
                'ask_user'
            )
        )

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX recurrence_rules_workspace_idx
    ON public.recurrence_rules(workspace_id);

CREATE INDEX recurrence_rules_task_idx
    ON public.recurrence_rules(
        workspace_id,
        task_id
    );

CREATE INDEX recurrence_rules_event_idx
    ON public.recurrence_rules(
        workspace_id,
        event_id
    );

CREATE INDEX recurrence_rules_created_by_idx
    ON public.recurrence_rules(created_by);

CREATE INDEX recurrence_rules_active_idx
    ON public.recurrence_rules(workspace_id)
    WHERE is_active = true
      AND is_paused = false;

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER recurrence_rules_set_updated_at
BEFORE UPDATE ON public.recurrence_rules
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.recurrence_rules
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY recurrence_rules_select_owner
ON public.recurrence_rules
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_rules.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY recurrence_rules_insert_owner
ON public.recurrence_rules
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_rules.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY recurrence_rules_update_owner
ON public.recurrence_rules
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_rules.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_rules.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY recurrence_rules_delete_owner
ON public.recurrence_rules
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_rules.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.recurrence_rules
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.recurrence_rules
TO authenticated;

GRANT INSERT (
    workspace_id,
    task_id,
    event_id,
    name,
    description,
    frequency,
    interval_value,
    recurrence_basis,
    timezone,
    start_date,
    end_date,
    max_occurrences,
    weekdays,
    month_days,
    months,
    scheduling_mode,
    missed_occurrence_policy,
    is_active,
    is_paused
)
ON TABLE public.recurrence_rules
TO authenticated;

GRANT UPDATE (
    name,
    description,
    frequency,
    interval_value,
    recurrence_basis,
    timezone,
    start_date,
    end_date,
    max_occurrences,
    weekdays,
    month_days,
    months,
    scheduling_mode,
    missed_occurrence_policy,
    is_active,
    is_paused
)
ON TABLE public.recurrence_rules
TO authenticated;

COMMIT;
