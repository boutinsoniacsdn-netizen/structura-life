BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.5 - Recurrence Exceptions
-- =====================================================

-- =====================================================
-- RELATIONSHIP INTEGRITY
-- =====================================================

ALTER TABLE public.recurrence_occurrences
ADD CONSTRAINT recurrence_occurrences_rule_id_unique
UNIQUE (
    workspace_id,
    recurrence_rule_id,
    id
);

-- =====================================================
-- RECURRENCE EXCEPTIONS TABLE
-- =====================================================

CREATE TABLE public.recurrence_exceptions (

    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    workspace_id uuid NOT NULL
        REFERENCES public.workspaces(id)
        ON DELETE CASCADE,

    recurrence_rule_id uuid NOT NULL,

    occurrence_id uuid,

    created_by uuid DEFAULT auth.uid()
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    occurrence_key text NOT NULL,

    exception_type text NOT NULL,

    original_date date NOT NULL,

    original_time time without time zone,

    replacement_date date,

    replacement_time time without time zone,

    replacement_duration_minutes integer,

    replacement_title text,

    replacement_description text,

    replacement_notes text,

    replacement_color text,

    replacement_priority text,

    reason text NOT NULL DEFAULT '',

    is_active boolean NOT NULL DEFAULT true,

    created_at timestamptz NOT NULL DEFAULT now(),

    updated_at timestamptz NOT NULL DEFAULT now(),

    -- =================================================
    -- RELATIONSHIPS
    -- =================================================

    CONSTRAINT recurrence_exceptions_workspace_id_unique
        UNIQUE (workspace_id, id),

    CONSTRAINT recurrence_exceptions_rule_fk
        FOREIGN KEY (
            workspace_id,
            recurrence_rule_id
        )
        REFERENCES public.recurrence_rules(
            workspace_id,
            id
        )
        ON DELETE CASCADE,

    CONSTRAINT recurrence_exceptions_occurrence_fk
        FOREIGN KEY (
            workspace_id,
            recurrence_rule_id,
            occurrence_id
        )
        REFERENCES public.recurrence_occurrences(
            workspace_id,
            recurrence_rule_id,
            id
        )
        ON DELETE SET NULL (occurrence_id),

    -- =================================================
    -- VALIDATION
    -- =================================================

    CONSTRAINT recurrence_exceptions_key_check
        CHECK (
            char_length(btrim(occurrence_key))
            BETWEEN 1 AND 250
        ),

    CONSTRAINT recurrence_exceptions_type_check
        CHECK (
            exception_type IN (
                'modify',
                'reschedule',
                'cancel',
                'skip'
            )
        ),

    CONSTRAINT recurrence_exceptions_reschedule_check
        CHECK (
            exception_type <> 'reschedule'
            OR replacement_date IS NOT NULL
            OR replacement_time IS NOT NULL
        ),

    CONSTRAINT recurrence_exceptions_duration_check
        CHECK (
            replacement_duration_minutes IS NULL
            OR replacement_duration_minutes > 0
        ),

    CONSTRAINT recurrence_exceptions_title_check
        CHECK (
            replacement_title IS NULL
            OR char_length(btrim(replacement_title))
                BETWEEN 1 AND 250
        ),

    CONSTRAINT recurrence_exceptions_description_check
        CHECK (
            replacement_description IS NULL
            OR char_length(replacement_description)
                <= 20000
        ),

    CONSTRAINT recurrence_exceptions_notes_check
        CHECK (
            replacement_notes IS NULL
            OR char_length(replacement_notes)
                <= 20000
        ),

    CONSTRAINT recurrence_exceptions_color_check
        CHECK (
            replacement_color IS NULL
            OR replacement_color ~ '^#[0-9A-Fa-f]{6}$'
        ),

    CONSTRAINT recurrence_exceptions_priority_check
        CHECK (
            replacement_priority IS NULL
            OR replacement_priority IN (
                'low',
                'normal',
                'high',
                'urgent',
                'essential'
            )
        ),

    CONSTRAINT recurrence_exceptions_reason_check
        CHECK (
            char_length(reason) <= 10000
        ),

    CONSTRAINT recurrence_exceptions_modify_check
        CHECK (
            exception_type <> 'modify'
            OR num_nonnulls(
                replacement_date,
                replacement_time,
                replacement_duration_minutes,
                replacement_title,
                replacement_description,
                replacement_notes,
                replacement_color,
                replacement_priority
            ) > 0
        ),

    CONSTRAINT recurrence_exceptions_cancel_skip_check
        CHECK (
            exception_type NOT IN ('cancel', 'skip')
            OR num_nonnulls(
                replacement_date,
                replacement_time,
                replacement_duration_minutes,
                replacement_title,
                replacement_description,
                replacement_notes,
                replacement_color,
                replacement_priority
            ) = 0
        )

);

-- =====================================================
-- DUPLICATE PREVENTION
-- =====================================================

CREATE UNIQUE INDEX recurrence_exceptions_active_key_idx
ON public.recurrence_exceptions(
    workspace_id,
    recurrence_rule_id,
    occurrence_key
)
WHERE is_active = true;

-- =====================================================
-- OCCURRENCE CONSISTENCY VALIDATION
-- =====================================================

CREATE FUNCTION public.validate_recurrence_exception()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF NEW.occurrence_id IS NOT NULL THEN

        IF NOT EXISTS (

            SELECT 1
            FROM public.recurrence_occurrences AS o

            WHERE o.id = NEW.occurrence_id

              AND o.workspace_id = NEW.workspace_id

              AND o.recurrence_rule_id =
                  NEW.recurrence_rule_id

              AND o.occurrence_key =
                  NEW.occurrence_key

              AND o.original_date =
                  NEW.original_date

              AND o.original_time
                  IS NOT DISTINCT FROM NEW.original_time

        ) THEN

            RAISE EXCEPTION
                'RECURRENCE_EXCEPTION_OCCURRENCE_MISMATCH';

        END IF;

    END IF;

    RETURN NEW;

END;
$$;

REVOKE ALL
ON FUNCTION public.validate_recurrence_exception()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER recurrence_exceptions_validate
BEFORE INSERT OR UPDATE
ON public.recurrence_exceptions
FOR EACH ROW
EXECUTE FUNCTION
    public.validate_recurrence_exception();

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX recurrence_exceptions_workspace_idx
    ON public.recurrence_exceptions(workspace_id);

CREATE INDEX recurrence_exceptions_rule_idx
    ON public.recurrence_exceptions(
        workspace_id,
        recurrence_rule_id
    );

CREATE INDEX recurrence_exceptions_occurrence_idx
    ON public.recurrence_exceptions(
        workspace_id,
        recurrence_rule_id,
        occurrence_id
    );

CREATE INDEX recurrence_exceptions_original_date_idx
    ON public.recurrence_exceptions(
        workspace_id,
        original_date
    );

CREATE INDEX recurrence_exceptions_replacement_date_idx
    ON public.recurrence_exceptions(
        workspace_id,
        replacement_date
    );

CREATE INDEX recurrence_exceptions_created_by_idx
    ON public.recurrence_exceptions(created_by);

-- =====================================================
-- AUTOMATIC UPDATED_AT
-- =====================================================

CREATE TRIGGER recurrence_exceptions_set_updated_at
BEFORE UPDATE ON public.recurrence_exceptions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.recurrence_exceptions
ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- SELECT POLICY
-- =====================================================

CREATE POLICY recurrence_exceptions_select_owner
ON public.recurrence_exceptions
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_exceptions.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- INSERT POLICY
-- =====================================================

CREATE POLICY recurrence_exceptions_insert_owner
ON public.recurrence_exceptions
FOR INSERT
TO authenticated
WITH CHECK (
    created_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_exceptions.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- UPDATE POLICY
-- =====================================================

CREATE POLICY recurrence_exceptions_update_owner
ON public.recurrence_exceptions
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_exceptions.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_exceptions.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- DELETE POLICY
-- =====================================================

CREATE POLICY recurrence_exceptions_delete_owner
ON public.recurrence_exceptions
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS w
        WHERE w.id = recurrence_exceptions.workspace_id
          AND w.owner_id = (SELECT auth.uid())
    )
);

-- =====================================================
-- PERMISSIONS
-- =====================================================

REVOKE ALL
ON TABLE public.recurrence_exceptions
FROM PUBLIC, anon, authenticated;

GRANT SELECT, DELETE
ON TABLE public.recurrence_exceptions
TO authenticated;

GRANT INSERT (
    workspace_id,
    recurrence_rule_id,
    occurrence_id,
    occurrence_key,
    exception_type,
    original_date,
    original_time,
    replacement_date,
    replacement_time,
    replacement_duration_minutes,
    replacement_title,
    replacement_description,
    replacement_notes,
    replacement_color,
    replacement_priority,
    reason,
    is_active
)
ON TABLE public.recurrence_exceptions
TO authenticated;

GRANT UPDATE (
    occurrence_id,
    exception_type,
    replacement_date,
    replacement_time,
    replacement_duration_minutes,
    replacement_title,
    replacement_description,
    replacement_notes,
    replacement_color,
    replacement_priority,
    reason,
    is_active
)
ON TABLE public.recurrence_exceptions
TO authenticated;

COMMIT;
