BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.9 - Task and Subtask Foundations
-- =====================================================

CREATE TABLE public.tasks (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    parent_task_id uuid,

    category_id uuid,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    title text NOT NULL,

    description text NOT NULL DEFAULT '',

    instructions text NOT NULL DEFAULT '',

    notes text NOT NULL DEFAULT '',

    color text,

    icon text NOT NULL DEFAULT '☑️',

    status text NOT NULL DEFAULT 'pending',

    priority text NOT NULL DEFAULT 'normal',

    scheduling_mode text NOT NULL DEFAULT 'manual',

    estimated_minutes integer NOT NULL DEFAULT 0,

    active_minutes integer NOT NULL DEFAULT 0,

    passive_minutes integer NOT NULL DEFAULT 0,

    actual_minutes integer,

    physical_effort integer NOT NULL DEFAULT 0,

    mental_effort integer NOT NULL DEFAULT 0,

    earliest_start_at timestamptz,

    due_at timestamptz,

    is_locked boolean NOT NULL DEFAULT false,

    is_archived boolean NOT NULL DEFAULT false,

    is_favorite boolean NOT NULL DEFAULT false,

    sort_order integer NOT NULL DEFAULT 0,

    completed_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT tasks_workspace_id_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT tasks_parent_fk
        FOREIGN KEY (workspace_id, parent_task_id)
        REFERENCES public.tasks(workspace_id, id)
        ON DELETE RESTRICT,

    CONSTRAINT tasks_category_fk
        FOREIGN KEY (workspace_id, category_id)
        REFERENCES public.calendar_categories(
            workspace_id,
            id
        )
        ON DELETE SET NULL (category_id),

    -- =================================================
    -- VALIDATION
    -- =================================================

    CONSTRAINT tasks_parent_check
        CHECK (
            parent_task_id IS NULL
            OR parent_task_id <> id
        ),

    CONSTRAINT tasks_title_check
        CHECK (
            char_length(btrim(title))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT tasks_description_check
        CHECK (
            char_length(description) <= 20000
        ),

    CONSTRAINT tasks_instructions_check
        CHECK (
            char_length(instructions) <= 50000
        ),

    CONSTRAINT tasks_notes_check
        CHECK (
            char_length(notes) <= 20000
        ),

    CONSTRAINT tasks_color_check
        CHECK (
            color IS NULL
            OR color ~ '^#[0-9A-Fa-f]{6}$'
        ),

    CONSTRAINT tasks_status_check
        CHECK (
            status IN (
                'pending',
                'scheduled',
                'in_progress',
                'completed',
                'cancelled',
                'postponed',
                'missed'
            )
        ),

    CONSTRAINT tasks_priority_check
        CHECK (
            priority IN (
                'low',
                'normal',
                'high',
                'urgent',
                'essential'
            )
        ),

    CONSTRAINT tasks_scheduling_mode_check
        CHECK (
            scheduling_mode IN (
                'manual',
                'automatic',
                'adaptive'
            )
        ),

    CONSTRAINT tasks_duration_check
        CHECK (
            estimated_minutes >= 0
            AND active_minutes >= 0
            AND passive_minutes >= 0
            AND (
                actual_minutes IS NULL
                OR actual_minutes >= 0
            )
        ),

    CONSTRAINT tasks_physical_effort_check
        CHECK (
            physical_effort BETWEEN 0 AND 5
        ),

    CONSTRAINT tasks_mental_effort_check
        CHECK (
            mental_effort BETWEEN 0 AND 5
        ),

    CONSTRAINT tasks_dates_check
        CHECK (
            earliest_start_at IS NULL
            OR due_at IS NULL
            OR due_at >= earliest_start_at
        ),

    CONSTRAINT tasks_sort_order_check
        CHECK (
            sort_order >= 0
        ),

    CONSTRAINT tasks_completion_check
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

CREATE INDEX tasks_workspace_idx
    ON public.tasks(workspace_id);

CREATE INDEX tasks_parent_idx
    ON public.tasks(
        workspace_id,
        parent_task_id,
        sort_order
    );

CREATE INDEX tasks_category_idx
    ON public.tasks(
        workspace_id,
        category_id
    );

CREATE INDEX tasks_status_idx
    ON public.tasks(
        workspace_id,
        status
    );

CREATE INDEX tasks_due_at_idx
    ON public.tasks(
        workspace_id,
        due_at
    );

CREATE INDEX tasks_created_by_idx
    ON public.tasks(created_by);

CREATE INDEX tasks_favorites_idx
    ON public.tasks(workspace_id)
    WHERE is_favorite = true
      AND is_archived = false;

-- =====================================================
-- TASK HIERARCHY VALIDATION
-- =====================================================

CREATE FUNCTION public.validate_task_hierarchy()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF NEW.parent_task_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF NEW.parent_task_id = NEW.id THEN
        RAISE EXCEPTION 'TASK_CANNOT_BE_ITS_OWN_PARENT';
    END IF;

    IF EXISTS (
        WITH RECURSIVE ancestors AS (

            SELECT
                t.id,
                t.parent_task_id

            FROM public.tasks AS t

            WHERE t.id = NEW.parent_task_id
              AND t.workspace_id = NEW.workspace_id

            UNION

            SELECT
                t.id,
                t.parent_task_id

            FROM public.tasks AS t

            INNER JOIN ancestors AS a
                ON t.id = a.parent_task_id

            WHERE t.workspace_id = NEW.workspace_id

        )

        SELECT 1
        FROM ancestors
        WHERE id = NEW.id
    ) THEN

        RAISE EXCEPTION 'TASK_HIERARCHY_CYCLE';

    END IF;

    RETURN NEW;

END;
$$;

REVOKE ALL
ON FUNCTION public.validate_task_hierarchy()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER tasks_validate_hierarchy
BEFORE INSERT OR UPDATE OF parent_task_id
ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.validate_task_hierarchy();

-- =====================================================
-- AUTOMATIC COMPLETION MANAGEMENT
-- =====================================================

CREATE FUNCTION public.manage_task_completion()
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
ON FUNCTION public.manage_task_completion()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER tasks_manage_completion
BEFORE INSERT OR UPDATE
ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.manage_task_completion();

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER tasks_set_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- CALENDAR EVENT CONNECTION
-- =====================================================

ALTER TABLE public.calendar_events
ADD COLUMN task_id uuid;

ALTER TABLE public.calendar_events
ADD CONSTRAINT calendar_events_task_fk
FOREIGN KEY (workspace_id, task_id)
REFERENCES public.tasks(workspace_id, id)
ON DELETE SET NULL (task_id);

CREATE INDEX calendar_events_task_idx
ON public.calendar_events(
    workspace_id,
    task_id
);

GRANT INSERT (task_id)
ON TABLE public.calendar_events
TO authenticated;

GRANT UPDATE (task_id)
ON TABLE public.calendar_events
TO authenticated;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.tasks
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY tasks_select_owner
ON public.tasks
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = tasks.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY tasks_insert_owner
ON public.tasks
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = tasks.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY tasks_update_owner
ON public.tasks
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = tasks.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = tasks.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY tasks_delete_owner
ON public.tasks
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = tasks.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.tasks
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.tasks
TO authenticated;

GRANT INSERT (
    workspace_id,
    parent_task_id,
    category_id,
    title,
    description,
    instructions,
    notes,
    color,
    icon,
    status,
    priority,
    scheduling_mode,
    estimated_minutes,
    active_minutes,
    passive_minutes,
    actual_minutes,
    physical_effort,
    mental_effort,
    earliest_start_at,
    due_at,
    is_locked,
    is_favorite,
    sort_order
)
ON TABLE public.tasks
TO authenticated;

GRANT UPDATE (
    parent_task_id,
    category_id,
    title,
    description,
    instructions,
    notes,
    color,
    icon,
    status,
    priority,
    scheduling_mode,
    estimated_minutes,
    active_minutes,
    passive_minutes,
    actual_minutes,
    physical_effort,
    mental_effort,
    earliest_start_at,
    due_at,
    is_locked,
    is_archived,
    is_favorite,
    sort_order
)
ON TABLE public.tasks
TO authenticated;

COMMIT;
