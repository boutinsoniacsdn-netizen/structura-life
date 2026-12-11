BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.2 - Calendar Foundations
-- =====================================================

CREATE TABLE public.calendars (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    name text NOT NULL,

    description text NOT NULL DEFAULT '',

    calendar_type text NOT NULL DEFAULT 'custom',

    color text NOT NULL DEFAULT '#10B981',

    icon text NOT NULL DEFAULT '📅',

    timezone text NOT NULL DEFAULT 'America/Toronto',

    is_default boolean NOT NULL DEFAULT false,

    is_visible boolean NOT NULL DEFAULT true,

    is_archived boolean NOT NULL DEFAULT false,

    sort_order integer NOT NULL DEFAULT 0,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT calendars_name_check
        CHECK (
            char_length(btrim(name)) BETWEEN 1 AND 120
        ),

    CONSTRAINT calendars_description_check
        CHECK (
            char_length(description) <= 5000
        ),

    CONSTRAINT calendars_type_check
        CHECK (
            calendar_type IN (
                'general',
                'personal',
                'family',
                'professional',
                'food',
                'animals',
                'health',
                'projects',
                'custom'
            )
        ),

    CONSTRAINT calendars_color_check
        CHECK (
            color ~ '^#[0-9A-Fa-f]{6}$'
        ),

    CONSTRAINT calendars_sort_order_check
        CHECK (
            sort_order >= 0
        ),

    CONSTRAINT calendars_default_archive_check
        CHECK (
            NOT (is_default AND is_archived)
        )

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX calendars_workspace_id_idx
    ON public.calendars(workspace_id);

CREATE INDEX calendars_created_by_idx
    ON public.calendars(created_by);

CREATE INDEX calendars_workspace_sort_idx
    ON public.calendars(workspace_id, sort_order);

CREATE UNIQUE INDEX calendars_one_default_per_workspace_idx
    ON public.calendars(workspace_id)
    WHERE is_default = true;

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER calendars_set_updated_at
    BEFORE UPDATE ON public.calendars
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.calendars
    ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SECURITY POLICIES
-- Initial version: workspace owners only
-- =====================================================

CREATE POLICY calendars_select_owner
    ON public.calendars
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendars.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY calendars_insert_owner
    ON public.calendars
    FOR INSERT
    TO authenticated
    WITH CHECK (
        created_by = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendars.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY calendars_update_owner
    ON public.calendars
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendars.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendars.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY calendars_delete_owner
    ON public.calendars
    FOR DELETE
    TO authenticated
    USING (
        is_default = false
        AND EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendars.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL ON TABLE public.calendars
    FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
    ON TABLE public.calendars
    TO authenticated;

GRANT INSERT (
    workspace_id,
    name,
    description,
    calendar_type,
    color,
    icon,
    timezone,
    is_visible,
    sort_order
)
ON TABLE public.calendars
TO authenticated;

GRANT UPDATE (
    name,
    description,
    color,
    icon,
    timezone,
    is_visible,
    is_archived,
    sort_order
)
ON TABLE public.calendars
TO authenticated;

COMMIT;
