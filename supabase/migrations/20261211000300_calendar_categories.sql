BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.5 - Calendar Categories
-- =====================================================

CREATE TABLE public.calendar_categories (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    name text NOT NULL,

    description text NOT NULL DEFAULT '',

    color text NOT NULL DEFAULT '#10B981',

    icon text NOT NULL DEFAULT '📌',

    is_favorite boolean NOT NULL DEFAULT false,

    is_archived boolean NOT NULL DEFAULT false,

    sort_order integer NOT NULL DEFAULT 0,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT calendar_categories_name_check
        CHECK (
            char_length(btrim(name)) BETWEEN 1 AND 120
        ),

    CONSTRAINT calendar_categories_description_check
        CHECK (
            char_length(description) <= 5000
        ),

    CONSTRAINT calendar_categories_color_check
        CHECK (
            color ~ '^#[0-9A-Fa-f]{6}$'
        ),

    CONSTRAINT calendar_categories_sort_order_check
        CHECK (
            sort_order >= 0
        ),

    CONSTRAINT calendar_categories_workspace_id_unique
        UNIQUE (workspace_id, id)

);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX calendar_categories_workspace_sort_idx
    ON public.calendar_categories(
        workspace_id,
        sort_order
    );

CREATE INDEX calendar_categories_created_by_idx
    ON public.calendar_categories(created_by);

CREATE UNIQUE INDEX calendar_categories_unique_name_idx
    ON public.calendar_categories(
        workspace_id,
        lower(btrim(name))
    )
    WHERE is_archived = false;

CREATE INDEX calendar_categories_favorites_idx
    ON public.calendar_categories(workspace_id)
    WHERE is_favorite = true
      AND is_archived = false;

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER calendar_categories_set_updated_at
    BEFORE UPDATE ON public.calendar_categories
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.calendar_categories
    ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY calendar_categories_select_owner
    ON public.calendar_categories
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendar_categories.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY calendar_categories_insert_owner
    ON public.calendar_categories
    FOR INSERT
    TO authenticated
    WITH CHECK (
        created_by = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendar_categories.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY calendar_categories_update_owner
    ON public.calendar_categories
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendar_categories.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendar_categories.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY calendar_categories_delete_owner
    ON public.calendar_categories
    FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.workspaces AS w
            WHERE w.id = calendar_categories.workspace_id
              AND w.owner_id = (SELECT auth.uid())
        )
    );

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.calendar_categories
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.calendar_categories
TO authenticated;

GRANT INSERT (
    workspace_id,
    name,
    description,
    color,
    icon,
    is_favorite,
    sort_order
)
ON TABLE public.calendar_categories
TO authenticated;

GRANT UPDATE (
    name,
    description,
    color,
    icon,
    is_favorite,
    is_archived,
    sort_order
)
ON TABLE public.calendar_categories
TO authenticated;

COMMIT;
