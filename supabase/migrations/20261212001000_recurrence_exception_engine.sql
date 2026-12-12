BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.7.3 - Recurrence Exception Engine
-- =====================================================

-- =====================================================
-- TRACK APPLIED EXCEPTIONS
-- =====================================================

ALTER TABLE public.recurrence_exceptions
ADD COLUMN applied_at timestamptz;

-- =====================================================
-- APPLY INDIVIDUAL RECURRENCE EXCEPTION
-- =====================================================

CREATE FUNCTION public.apply_recurrence_exception(
    p_exception_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE

    v_exception public.recurrence_exceptions%ROWTYPE;

    v_occurrence public.recurrence_occurrences%ROWTYPE;

    v_rule public.recurrence_rules%ROWTYPE;

    v_date date;

    v_time time without time zone;

    v_duration integer;

    v_starts_at timestamptz;

    v_ends_at timestamptz;

    v_status text;

    v_rescheduled boolean;

BEGIN

    -- =================================================
    -- AUTHENTICATION
    -- =================================================

    IF auth.uid() IS NULL THEN

        RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';

    END IF;

    IF p_exception_id IS NULL THEN

        RAISE EXCEPTION 'EXCEPTION_ID_REQUIRED';

    END IF;

    -- =================================================
    -- LOAD EXCEPTION
    -- =================================================

    SELECT e.*
    INTO v_exception

    FROM public.recurrence_exceptions AS e

    JOIN public.workspaces AS w
      ON w.id = e.workspace_id

    WHERE e.id = p_exception_id
      AND w.owner_id = auth.uid()

    FOR UPDATE OF e;

    IF NOT FOUND THEN

        RAISE EXCEPTION 'RECURRENCE_EXCEPTION_NOT_FOUND';

    END IF;

    IF NOT v_exception.is_active THEN

        RETURN false;

    END IF;

    -- =================================================
    -- PREVENT DUPLICATE APPLICATION
    -- =================================================

    IF v_exception.applied_at IS NOT NULL THEN

        RETURN false;

    END IF;

    -- =================================================
    -- LOAD RECURRENCE RULE
    -- =================================================

    SELECT r.*
    INTO v_rule

    FROM public.recurrence_rules AS r

    WHERE r.workspace_id = v_exception.workspace_id

      AND r.id = v_exception.recurrence_rule_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION 'RECURRENCE_RULE_NOT_FOUND';

    END IF;

    -- =================================================
    -- FIND TARGET OCCURRENCE
    -- =====================================================

    SELECT o.*
    INTO v_occurrence

    FROM public.recurrence_occurrences AS o

    WHERE o.workspace_id = v_exception.workspace_id

      AND o.recurrence_rule_id =
          v_exception.recurrence_rule_id

      AND o.occurrence_key =
          v_exception.occurrence_key

    FOR UPDATE OF o;

    -- Future occurrence not generated yet.

    IF NOT FOUND THEN

        RETURN false;

    END IF;

    -- =================================================
    -- VALIDATE ORIGINAL OCCURRENCE
    -- =================================================

    IF v_occurrence.original_date
       IS DISTINCT FROM v_exception.original_date

       OR v_occurrence.original_time
       IS DISTINCT FROM v_exception.original_time THEN

        RAISE EXCEPTION
            'RECURRENCE_EXCEPTION_ORIGINAL_MISMATCH';

    END IF;

    IF v_exception.occurrence_id IS NOT NULL

       AND v_exception.occurrence_id <>
           v_occurrence.id THEN

        RAISE EXCEPTION
            'RECURRENCE_EXCEPTION_OCCURRENCE_MISMATCH';

    END IF;

    -- =================================================
    -- PROTECT COMPLETED AND LOCKED OCCURRENCES
    -- =================================================

    IF v_occurrence.is_locked THEN

        RAISE EXCEPTION 'OCCURRENCE_IS_LOCKED';

    END IF;

    IF v_occurrence.status IN (
        'completed',
        'in_progress',
        'cancelled',
        'skipped',
        'missed'
    ) THEN

        RAISE EXCEPTION
            'OCCURRENCE_STATUS_PROTECTED';

    END IF;

    -- =================================================
    -- CANCEL OR SKIP OCCURRENCE
    -- =================================================

    IF v_exception.exception_type IN (
        'cancel',
        'skip'
    ) THEN

        v_status := CASE

            WHEN v_exception.exception_type = 'cancel'
                THEN 'cancelled'

            ELSE 'skipped'

        END;

        UPDATE public.recurrence_occurrences

        SET

            status = v_status,

            is_modified = true

        WHERE workspace_id = v_occurrence.workspace_id

          AND id = v_occurrence.id;

        UPDATE public.recurrence_exceptions

        SET

            occurrence_id = v_occurrence.id,

            applied_at = now()

        WHERE workspace_id = v_exception.workspace_id

          AND id = v_exception.id;

        RETURN true;

    END IF;

    -- =================================================
    -- CALCULATE REPLACEMENT VALUES
    -- =================================================

    v_date := COALESCE(
        v_exception.replacement_date,
        v_occurrence.scheduled_date
    );

    v_time := COALESCE(
        v_exception.replacement_time,
        v_occurrence.scheduled_time
    );

    v_duration := COALESCE(
        v_exception.replacement_duration_minutes,
        v_occurrence.estimated_minutes
    );

    v_rescheduled := (

        v_date IS DISTINCT FROM
            v_occurrence.scheduled_date

        OR

        v_time IS DISTINCT FROM
            v_occurrence.scheduled_time

    );

    -- =================================================
    -- VALIDATE TIMEZONE
    -- =================================================

    IF NOT EXISTS (

        SELECT 1

        FROM pg_catalog.pg_timezone_names AS tz

        WHERE tz.name = v_occurrence.timezone

    ) THEN

        RAISE EXCEPTION 'INVALID_OCCURRENCE_TIMEZONE';

    END IF;

    -- =================================================
    -- CALCULATE START AND END TIMES
    -- =================================================

    v_starts_at := NULL;

    v_ends_at := NULL;

    IF v_time IS NOT NULL

       AND v_duration > 0 THEN

        v_starts_at := (

            v_date + v_time

        ) AT TIME ZONE v_occurrence.timezone;

        v_ends_at :=

            v_starts_at

            + make_interval(
                mins => v_duration
            );

    END IF;

    -- =================================================
    -- APPLY MODIFICATION
    -- =================================================

    UPDATE public.recurrence_occurrences

    SET

        scheduled_date = v_date,

        scheduled_time = v_time,

        starts_at = v_starts_at,

        ends_at = v_ends_at,

        estimated_minutes = v_duration,

        title = COALESCE(
            v_exception.replacement_title,
            v_occurrence.title
        ),

        description = COALESCE(
            v_exception.replacement_description,
            v_occurrence.description
        ),

        notes = COALESCE(
            v_exception.replacement_notes,
            v_occurrence.notes
        ),

        status = CASE

            WHEN v_rescheduled THEN 'scheduled'

            ELSE v_occurrence.status

        END,

        is_modified = true,

        reschedule_count =

            v_occurrence.reschedule_count

            + CASE

                WHEN v_rescheduled THEN 1

                ELSE 0

              END

    WHERE workspace_id = v_occurrence.workspace_id

      AND id = v_occurrence.id;

    -- =================================================
    -- MARK EXCEPTION AS APPLIED
    -- =================================================

    UPDATE public.recurrence_exceptions

    SET

        occurrence_id = v_occurrence.id,

        applied_at = now()

    WHERE workspace_id = v_exception.workspace_id

      AND id = v_exception.id;

    RETURN true;

END;
$$;

-- =====================================================
-- APPLY PENDING EXCEPTIONS FOR A RECURRENCE RULE
-- =====================================================

CREATE FUNCTION public.apply_pending_recurrence_exceptions(
    p_rule_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE

    v_exception record;

    v_applied integer := 0;

BEGIN

    IF auth.uid() IS NULL THEN

        RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';

    END IF;

    IF NOT EXISTS (

        SELECT 1

        FROM public.recurrence_rules AS r

        JOIN public.workspaces AS w
          ON w.id = r.workspace_id

        WHERE r.id = p_rule_id

          AND w.owner_id = auth.uid()

    ) THEN

        RAISE EXCEPTION 'RECURRENCE_RULE_NOT_FOUND';

    END IF;

    FOR v_exception IN

        SELECT e.id

        FROM public.recurrence_exceptions AS e

        JOIN public.recurrence_occurrences AS o

          ON o.workspace_id = e.workspace_id

         AND o.recurrence_rule_id =
             e.recurrence_rule_id

         AND o.occurrence_key =
             e.occurrence_key

        WHERE e.recurrence_rule_id = p_rule_id

          AND e.is_active = true

          AND e.applied_at IS NULL

          AND o.is_locked = false

          AND o.status IN (
              'pending',
              'scheduled',
              'postponed'
          )

        ORDER BY
            e.created_at,
            e.id

    LOOP

        IF public.apply_recurrence_exception(
            v_exception.id
        ) THEN

            v_applied := v_applied + 1;

        END IF;

    END LOOP;

    RETURN v_applied;

END;
$$;

-- =====================================================
-- PENDING EXCEPTIONS INDEX
-- =====================================================

CREATE INDEX recurrence_exceptions_pending_idx

ON public.recurrence_exceptions(
    workspace_id,
    recurrence_rule_id
)

WHERE is_active = true

AND applied_at IS NULL;

-- =====================================================
-- PERMISSIONS
-- =====================================================

GRANT UPDATE (
    applied_at
)
ON TABLE public.recurrence_exceptions
TO authenticated;

GRANT UPDATE (
    scheduled_date,
    scheduled_time,
    starts_at,
    ends_at,
    estimated_minutes,
    title,
    description,
    notes,
    status,
    is_modified,
    reschedule_count
)
ON TABLE public.recurrence_occurrences
TO authenticated;

-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL

ON FUNCTION public.apply_recurrence_exception(uuid)

FROM PUBLIC, anon, authenticated;

GRANT EXECUTE

ON FUNCTION public.apply_recurrence_exception(uuid)

TO authenticated;

REVOKE ALL

ON FUNCTION public.apply_pending_recurrence_exceptions(uuid)

FROM PUBLIC, anon, authenticated;

GRANT EXECUTE

ON FUNCTION public.apply_pending_recurrence_exceptions(uuid)

TO authenticated;

COMMIT;
