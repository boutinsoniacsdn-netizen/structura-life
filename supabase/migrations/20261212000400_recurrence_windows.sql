BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.3 - Recurrence Seasonal Windows
-- =====================================================

CREATE TABLE public.recurrence_windows (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    recurrence_rule_id uuid NOT NULL,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    name text NOT NULL,

    description text NOT NULL DEFAULT '',

    window_type text NOT NULL DEFAULT 'annual',

    season text NOT NULL DEFAULT 'custom',

    start_month smallint,

    start_day smallint,

    end_month smallint,

    end_day smallint,

    start_date date,

    end_date date,

    preferred_month smallint,

    preferred_day smallint,

    minimum_occurrences integer NOT NULL DEFAULT 1,

    maximum_occurrences integer,

    allow_split boolean NOT NULL DEFAULT true,

    allow_rescheduling boolean NOT NULL DEFAULT true,

    maximum_daily_minutes integer,

    minimum_session_minutes integer,

    is_active boolean NOT NULL DEFAULT true,

    sort_order integer NOT NULL DEFAULT 0,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT recurrence_windows_workspace_id_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT recurrence_windows_rule_fk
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

    CONSTRAINT recurrence_windows_name_check
        CHECK (
            char_length(btrim(name))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT recurrence_windows_description_check
        CHECK (
            char_length(description) <= 20000
        ),

    CONSTRAINT recurrence_windows_type_check
        CHECK (
            window_type IN (
                'annual',
                'specific'
            )
        ),

    CONSTRAINT recurrence_windows_season_check
        CHECK (
            season IN (
                'spring',
                'summer',
                'autumn',
                'winter',
                'custom'
            )
        ),

    CONSTRAINT recurrence_windows_start_month_check
        CHECK (
            start_month IS NULL
            OR start_month BETWEEN 1 AND 12
        ),

    CONSTRAINT recurrence_windows_end_month_check
        CHECK (
            end_month IS NULL
            OR end_month BETWEEN 1 AND 12
        ),

    CONSTRAINT recurrence_windows_start_day_check
        CHECK (
            start_day IS NULL
            OR start_day BETWEEN 1 AND
                CASE
                    WHEN start_month = 2 THEN 29
                    WHEN start_month IN (4, 6, 9, 11)
                        THEN 30
                    ELSE 31
                END
        ),

    CONSTRAINT recurrence_windows_end_day_check
        CHECK (
            end_day IS NULL
            OR end_day BETWEEN 1 AND
                CASE
                    WHEN end_month = 2 THEN 29
                    WHEN end_month IN (4, 6, 9, 11)
                        THEN 30
                    ELSE 31
                END
        ),

    CONSTRAINT recurrence_windows_preferred_date_check
        CHECK (
            (
                preferred_month IS NULL
                AND preferred_day IS NULL
            )
            OR
            (
                preferred_month IS NOT NULL
                AND preferred_day IS NOT NULL
                AND preferred_month BETWEEN 1 AND 12
                AND preferred_day BETWEEN 1 AND
                    CASE
                        WHEN preferred_month = 2 THEN 29
                        WHEN preferred_month IN (4, 6, 9, 11)
                            THEN 30
                        ELSE 31
                    END
            )
        ),

    CONSTRAINT recurrence_windows_period_check
        CHECK (
            (
                window_type = 'annual'
                AND start_month IS NOT NULL
                AND start_day IS NOT NULL
                AND end_month IS NOT NULL
                AND end_day IS NOT NULL
                AND start_date IS NULL
                AND end_date IS NULL
            )
            OR
            (
                window_type = 'specific'
                AND start_date IS NOT NULL
                AND end_date IS NOT NULL
                AND end_date >= start_date
                AND start_month IS NULL
                AND start_day IS NULL
                AND end_month IS NULL
                AND end_day IS NULL
                AND preferred_month IS NULL
                AND preferred_day IS NULL
            )
        ),

    CONSTRAINT recurrence_windows_preferred_range_check
        CHECK (
            preferred_month IS NULL
            OR
            (
                (
                    start_month * 100 + start_day
                    <= end_month * 100 + end_day

                    AND preferred_month * 100 + preferred_day
                    BETWEEN
                        start_month * 100 + start_day
                    AND
                        end_month * 100 + end_day
                )
                OR
                (
                    start_month * 100 + start_day
                    > end_month * 100 + end_day

                    AND
                    (
                        preferred_month * 100 + preferred_day
                        >= start_month * 100 + start_day

                        OR preferred_month * 100 + preferred_day
                        <= end_month * 100 + end_day
                    )
                )
            )
        ),

    CONSTRAINT recurrence_windows_occurrences_check
        CHECK (
            minimum_occurrences >= 1
            AND (
                maximum_occurrences IS NULL
                OR maximum_occurrences >= minimum_occurrences
            )
        ),

    CONSTRAINT recurrence_windows_daily_minutes_check
        CHECK (
            maximum_daily_minutes IS NULL
            OR maximum_daily_minutes BETWEEN 1 AND 1440
        ),

    CONSTRAINT recurrence_windows_session_minutes_check
        CHECK (
            minimum_session_minutes IS NULL
            OR minimum_session_minutes BETWEEN 1 AND 1440
        ),

    CONSTRAINT recurrence_windows_duration_check
        CHECK (
            maximum_daily_minutes IS NULL
            OR minimum_session_minutes IS NULL
            OR minimum_session_minutes <= maximum_daily_minutes
        ),

    CONSTRAINT recurrence_windows_sort_order_check
        CHECK (
            sort_order >= 0
        )

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX recurrence_windows_workspace_idx
    ON public.recurrence_windows(workspace_id);

CREATE INDEX recurrence_windows_rule_idx
    ON public.recurrence_windows(
        workspace_id,
        recurrence_rule_id,
        sort_order
    );

CREATE INDEX recurrence_windows_season_idx
    ON public.recurrence_windows(
        workspace_id,
        season
    );

CREATE INDEX recurrence_windows_created_by_idx
    ON public.recurrence_windows(created_by);

CREATE INDEX recurrence_windows_active_idx
    ON public.recurrence_windows(
        workspace_id,
        recurrence_rule_id
    )
    WHERE is_active = true;

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER recurrence_windows_set_updated_at
BEFORE UPDATE ON public.recurrence_windows
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.recurrence_windows
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY recurrence_windows_select_owner
ON public.recurrence_windows
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_windows.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY recurrence_windows_insert_owner
ON public.recurrence_windows
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_windows.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY recurrence_windows_update_owner
ON public.recurrence_windows
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_windows.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_windows.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY recurrence_windows_delete_owner
ON public.recurrence_windows
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_windows.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.recurrence_windows
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.recurrence_windows
TO authenticated;

GRANT INSERT (
    workspace_id,
    recurrence_rule_id,
    name,
    description,
    window_type,
    season,
    start_month,
    start_day,
    end_month,
    end_day,
    start_date,
    end_date,
    preferred_month,
    preferred_day,
    minimum_occurrences,
    maximum_occurrences,
    allow_split,
    allow_rescheduling,
    maximum_daily_minutes,
    minimum_session_minutes,
    is_active,
    sort_order
)
ON TABLE public.recurrence_windows
TO authenticated;

GRANT UPDATE (
    name,
    description,
    window_type,
    season,
    start_month,
    start_day,
    end_month,
    end_day,
    start_date,
    end_date,
    preferred_month,
    preferred_day,
    minimum_occurrences,
    maximum_occurrences,
    allow_split,
    allow_rescheduling,
    maximum_daily_minutes,
    minimum_session_minutes,
    is_active,
    sort_order
)
ON TABLE public.recurrence_windows
TO authenticated;

COMMIT;
