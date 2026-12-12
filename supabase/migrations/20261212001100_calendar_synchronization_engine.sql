BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.7.4 - Calendar Synchronization Engine
-- =====================================================

-- =====================================================
-- PREVENT DUPLICATE EVENT ASSOCIATIONS
-- =====================================================

CREATE UNIQUE INDEX recurrence_occurrences_calendar_event_unique

ON public.recurrence_occurrences (
    workspace_id,
    calendar_event_id
)

WHERE calendar_event_id IS NOT NULL;

-- =====================================================
-- SYNCHRONIZE INDIVIDUAL OCCURRENCE
-- =====================================================

CREATE FUNCTION public.sync_recurrence_occurrence(
    p_occurrence_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE

    v_occurrence public.recurrence_occurrences%ROWTYPE;

    v_rule public.recurrence_rules%ROWTYPE;

    v_task public.tasks%ROWTYPE;

    v_source_event public.calendar_events%ROWTYPE;

    v_target_event public.calendar_events%ROWTYPE;

    v_calendar_id uuid;

    v_category_id uuid;

    v_event_id uuid;

    v_color text;

    v_icon text := '📅';

    v_priority text := 'normal';

    v_event_type text := 'event';

    v_location text := '';

    v_status text;

    v_scheduling_mode text;

    v_all_day boolean;

    v_start_date date;

    v_end_date date;

    v_starts_at timestamptz;

    v_ends_at timestamptz;

    v_completed_at timestamptz;

    v_preparation_minutes integer := 0;

    v_travel_before_minutes integer := 0;

    v_travel_after_minutes integer := 0;

    v_exception record;

    v_affected integer;

BEGIN

    -- =================================================
    -- AUTHENTICATION
    -- =================================================

    IF auth.uid() IS NULL THEN

        RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';

    END IF;

    IF p_occurrence_id IS NULL THEN

        RAISE EXCEPTION 'OCCURRENCE_ID_REQUIRED';

    END IF;

    -- =================================================
    -- LOAD OCCURRENCE
    -- =================================================

    SELECT o.*

    INTO v_occurrence

    FROM public.recurrence_occurrences AS o

    JOIN public.workspaces AS w
      ON w.id = o.workspace_id

    WHERE o.id = p_occurrence_id

      AND w.owner_id = auth.uid()

    FOR UPDATE OF o;

    IF NOT FOUND THEN

        RAISE EXCEPTION 'OCCURRENCE_NOT_FOUND';

    END IF;

    -- =================================================
    -- LOAD RECURRENCE RULE
    -- =================================================

    SELECT r.*

    INTO v_rule

    FROM public.recurrence_rules AS r

    WHERE r.id = v_occurrence.recurrence_rule_id

      AND r.workspace_id = v_occurrence.workspace_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION 'RECURRENCE_RULE_NOT_FOUND';

    END IF;

    -- =================================================
    -- LOAD TASK INFORMATION
    -- =================================================

    IF v_rule.task_id IS NOT NULL THEN

        SELECT t.*

        INTO v_task

        FROM public.tasks AS t

        WHERE t.id = v_rule.task_id

          AND t.workspace_id =
              v_occurrence.workspace_id;

        IF NOT FOUND THEN

            RAISE EXCEPTION 'SOURCE_TASK_NOT_FOUND';

        END IF;

        v_category_id := v_task.category_id;

        v_color := v_task.color;

        v_icon := v_task.icon;

        v_priority := v_task.priority;

        v_event_type := 'task';

    -- =================================================
    -- LOAD ORIGINAL EVENT INFORMATION
    -- =================================================

    ELSIF v_rule.event_id IS NOT NULL THEN

        SELECT e.*

        INTO v_source_event

        FROM public.calendar_events AS e

        WHERE e.id = v_rule.event_id

          AND e.workspace_id =
              v_occurrence.workspace_id;

        IF NOT FOUND THEN

            RAISE EXCEPTION 'SOURCE_EVENT_NOT_FOUND';

        END IF;

        v_calendar_id :=
            v_source_event.calendar_id;

        v_category_id :=
            v_source_event.category_id;

        v_color :=
            v_source_event.color;

        v_icon :=
            v_source_event.icon;

        v_priority :=
            v_source_event.priority;

        v_event_type :=
            v_source_event.event_type;

        v_location :=
            v_source_event.location;

        v_preparation_minutes :=
            v_source_event.preparation_minutes;

        v_travel_before_minutes :=
            v_source_event.travel_before_minutes;

        v_travel_after_minutes :=
            v_source_event.travel_after_minutes;

    ELSE

        RAISE EXCEPTION 'RECURRENCE_SOURCE_NOT_FOUND';

    END IF;

    -- =================================================
    -- SELECT DEFAULT CALENDAR
    -- =================================================

    IF v_calendar_id IS NULL THEN

        SELECT c.id

        INTO v_calendar_id

        FROM public.calendars AS c

        WHERE c.workspace_id =
              v_occurrence.workspace_id

          AND c.is_default = true

          AND c.is_archived = false;

        IF NOT FOUND THEN

            RAISE EXCEPTION 'DEFAULT_CALENDAR_NOT_FOUND';

        END IF;

    END IF;

    -- =================================================
    -- APPLY EXCEPTION APPEARANCE
    -- =================================================

    FOR v_exception IN

        SELECT
            e.replacement_color,
            e.replacement_priority

        FROM public.recurrence_exceptions AS e

        WHERE e.workspace_id =
              v_occurrence.workspace_id

          AND e.recurrence_rule_id =
              v_occurrence.recurrence_rule_id

          AND e.occurrence_key =
              v_occurrence.occurrence_key

          AND e.is_active = true

          AND e.applied_at IS NOT NULL

        ORDER BY
            e.applied_at,
            e.id

    LOOP

        v_color := COALESCE(
            v_exception.replacement_color,
            v_color
        );

        v_priority := COALESCE(
            v_exception.replacement_priority,
            v_priority
        );

    END LOOP;

    -- =================================================
    -- MAP OCCURRENCE STATUS
    -- =================================================

    v_status := CASE v_occurrence.status

        WHEN 'pending' THEN 'scheduled'

        WHEN 'scheduled' THEN 'scheduled'

        WHEN 'in_progress' THEN 'in_progress'

        WHEN 'completed' THEN 'completed'

        WHEN 'cancelled' THEN 'cancelled'

        WHEN 'skipped' THEN 'cancelled'

        WHEN 'postponed' THEN 'postponed'

        WHEN 'missed' THEN 'missed'

        ELSE NULL

    END;

    IF v_status IS NULL THEN

        RAISE EXCEPTION 'UNSUPPORTED_OCCURRENCE_STATUS';

    END IF;

    IF v_status = 'completed' THEN

        v_completed_at :=
            v_occurrence.completed_at;

        IF v_completed_at IS NULL THEN

            RAISE EXCEPTION 'COMPLETION_DATE_REQUIRED';

        END IF;

    ELSE

        v_completed_at := NULL;

    END IF;

    -- =================================================
    -- MAP SCHEDULING MODE
    -- =================================================

    v_scheduling_mode :=
        CASE v_occurrence.generation_mode

            WHEN 'manual' THEN 'manual'

            WHEN 'automatic' THEN 'automatic'

            WHEN 'adaptive' THEN 'adaptive'

            ELSE NULL

        END;

    IF v_scheduling_mode IS NULL THEN

        RAISE EXCEPTION 'UNSUPPORTED_GENERATION_MODE';

    END IF;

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
    -- CALCULATE CALENDAR DATES
    -- =================================================

    IF v_occurrence.scheduled_time IS NULL THEN

        v_all_day := true;

        v_start_date :=
            v_occurrence.scheduled_date;

        v_end_date :=
            v_start_date + 1;

        v_starts_at := NULL;

        v_ends_at := NULL;

    ELSE

        v_all_day := false;

        v_start_date := NULL;

        v_end_date := NULL;

        v_starts_at := COALESCE(

            v_occurrence.starts_at,

            (
                v_occurrence.scheduled_date
                + v_occurrence.scheduled_time
            ) AT TIME ZONE v_occurrence.timezone

        );

        v_ends_at := COALESCE(

            v_occurrence.ends_at,

            v_starts_at + make_interval(

                mins => GREATEST(
                    v_occurrence.estimated_minutes,
                    1
                )

            )

        );

        IF v_ends_at <= v_starts_at THEN

            RAISE EXCEPTION 'INVALID_OCCURRENCE_DURATION';

        END IF;

    END IF;

    -- =================================================
    -- CHECK EXISTING CALENDAR EVENT
    -- =================================================

    v_event_id :=
        v_occurrence.calendar_event_id;

    IF v_event_id IS NOT NULL THEN

        -- Protect the original recurring event.

        IF v_rule.event_id IS NOT NULL

           AND v_event_id = v_rule.event_id THEN

            RAISE EXCEPTION
                'CANNOT_OVERWRITE_SOURCE_EVENT';

        END IF;

        SELECT e.*

        INTO v_target_event

        FROM public.calendar_events AS e

        WHERE e.id = v_event_id

          AND e.workspace_id =
              v_occurrence.workspace_id

        FOR UPDATE OF e;

        IF NOT FOUND THEN

            RAISE EXCEPTION 'LINKED_EVENT_NOT_FOUND';

        END IF;

        IF v_target_event.is_locked THEN

            RETURN v_event_id;

        END IF;

        IF v_target_event.status = 'completed'

           AND v_status <> 'completed' THEN

            RAISE EXCEPTION
                'COMPLETED_EVENT_IS_PROTECTED';

        END IF;

        -- Preserve the selected calendar.

        v_calendar_id :=
            v_target_event.calendar_id;

        -- =============================================
        -- UPDATE EXISTING EVENT
        -- =============================================

        UPDATE public.calendar_events

        SET

            category_id = v_category_id,

            title = v_occurrence.title,

            description = v_occurrence.description,

            notes = v_occurrence.notes,

            location = v_location,

            event_type = v_event_type,

            color = v_color,

            icon = v_icon,

            timezone = v_occurrence.timezone,

            starts_at = v_starts_at,

            ends_at = v_ends_at,

            start_date = v_start_date,

            end_date = v_end_date,

            all_day = v_all_day,

            status = v_status,

            priority = v_priority,

            scheduling_mode = v_scheduling_mode,

            is_locked = v_occurrence.is_locked,

            preparation_minutes =
                v_preparation_minutes,

            travel_before_minutes =
                v_travel_before_minutes,

            travel_after_minutes =
                v_travel_after_minutes,

            completed_at = v_completed_at,

            task_id = v_rule.task_id

        WHERE id = v_event_id

          AND workspace_id =
              v_occurrence.workspace_id;

        GET DIAGNOSTICS v_affected = ROW_COUNT;

        IF v_affected <> 1 THEN

            RAISE EXCEPTION 'CALENDAR_EVENT_UPDATE_FAILED';

        END IF;

        RETURN v_event_id;

    END IF;

    -- =================================================
    -- CREATE CALENDAR EVENT
    -- =================================================

    INSERT INTO public.calendar_events (

        workspace_id,
        calendar_id,
        category_id,
        task_id,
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
        travel_after_minutes,
        completed_at

    )

    VALUES (

        v_occurrence.workspace_id,
        v_calendar_id,
        v_category_id,
        v_rule.task_id,
        v_occurrence.title,
        v_occurrence.description,
        v_occurrence.notes,
        v_location,
        v_event_type,
        v_color,
        v_icon,
        v_occurrence.timezone,
        v_starts_at,
        v_ends_at,
        v_start_date,
        v_end_date,
        v_all_day,
        v_status,
        v_priority,
        v_scheduling_mode,
        v_occurrence.is_locked,
        v_preparation_minutes,
        v_travel_before_minutes,
        v_travel_after_minutes,
        v_completed_at

    )

    RETURNING id INTO v_event_id;

    -- =================================================
    -- LINK OCCURRENCE TO CALENDAR EVENT
    -- =================================================

    UPDATE public.recurrence_occurrences

    SET calendar_event_id = v_event_id

    WHERE id = v_occurrence.id

      AND workspace_id =
          v_occurrence.workspace_id;

    GET DIAGNOSTICS v_affected = ROW_COUNT;

    IF v_affected <> 1 THEN

        RAISE EXCEPTION 'OCCURRENCE_LINK_FAILED';

    END IF;

    RETURN v_event_id;

END;
$$;

-- =====================================================
-- SYNCHRONIZE OCCURRENCES WITHIN A DATE RANGE
-- =====================================================

CREATE FUNCTION public.sync_recurrence_calendar(
    p_rule_id uuid,
    p_from_date date,
    p_to_date date
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE

    v_occurrence record;

    v_workspace_id uuid;

    v_count integer := 0;

BEGIN

    IF auth.uid() IS NULL THEN

        RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';

    END IF;

    IF p_rule_id IS NULL

       OR p_from_date IS NULL

       OR p_to_date IS NULL THEN

        RAISE EXCEPTION 'INVALID_SYNC_PARAMETERS';

    END IF;

    IF NOT isfinite(p_from_date)

       OR NOT isfinite(p_to_date) THEN

        RAISE EXCEPTION 'INVALID_SYNC_DATES';

    END IF;

    IF p_to_date < p_from_date THEN

        RAISE EXCEPTION 'INVALID_SYNC_DATE_RANGE';

    END IF;

    IF p_to_date - p_from_date > 366 THEN

        RAISE EXCEPTION 'SYNC_RANGE_TOO_LARGE';

    END IF;

    SELECT r.workspace_id

    INTO v_workspace_id

    FROM public.recurrence_rules AS r

    JOIN public.workspaces AS w

      ON w.id = r.workspace_id

    WHERE r.id = p_rule_id

      AND w.owner_id = auth.uid();

    IF NOT FOUND THEN

        RAISE EXCEPTION 'RECURRENCE_RULE_NOT_FOUND';

    END IF;

    FOR v_occurrence IN

        SELECT o.id

        FROM public.recurrence_occurrences AS o

        WHERE o.workspace_id = v_workspace_id

          AND o.recurrence_rule_id = p_rule_id

          AND (

              o.scheduled_date BETWEEN
                  p_from_date AND p_to_date

              OR

              o.original_date BETWEEN
                  p_from_date AND p_to_date

          )

        ORDER BY

            o.scheduled_date,

            o.scheduled_time,

            o.id

    LOOP

        PERFORM public.sync_recurrence_occurrence(
            v_occurrence.id
        );

        v_count := v_count + 1;

    END LOOP;

    RETURN v_count;

END;
$$;

-- =====================================================
-- COMPLETE RECURRENCE PROCESSING PIPELINE
-- =====================================================

CREATE FUNCTION public.process_recurrence_rule(
    p_rule_id uuid,
    p_from_date date,
    p_to_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE

    v_generated integer;

    v_exceptions integer;

    v_synchronized integer;

BEGIN

    IF auth.uid() IS NULL THEN

        RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';

    END IF;

    -- Step 1: Generate occurrences.

    v_generated :=
        public.generate_recurrence_occurrences(

            p_rule_id,
            p_from_date,
            p_to_date

        );

    -- Step 2: Apply pending exceptions.

    v_exceptions :=
        public.apply_pending_recurrence_exceptions(
            p_rule_id
        );

    -- Step 3: Synchronize calendar.

    v_synchronized :=
        public.sync_recurrence_calendar(

            p_rule_id,
            p_from_date,
            p_to_date

        );

    RETURN jsonb_build_object(

        'rule_id', p_rule_id,

        'generated_occurrences', v_generated,

        'applied_exceptions', v_exceptions,

        'synchronized_occurrences', v_synchronized,

        'processed_at', now()

    );

END;
$$;

-- =====================================================
-- TABLE PERMISSIONS
-- =====================================================

GRANT UPDATE (
    calendar_event_id
)
ON TABLE public.recurrence_occurrences
TO authenticated;

-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL

ON FUNCTION public.sync_recurrence_occurrence(uuid)

FROM PUBLIC, anon, authenticated;

GRANT EXECUTE

ON FUNCTION public.sync_recurrence_occurrence(uuid)

TO authenticated;

REVOKE ALL

ON FUNCTION public.sync_recurrence_calendar(
    uuid,
    date,
    date
)

FROM PUBLIC, anon, authenticated;

GRANT EXECUTE

ON FUNCTION public.sync_recurrence_calendar(
    uuid,
    date,
    date
)

TO authenticated;

REVOKE ALL

ON FUNCTION public.process_recurrence_rule(
    uuid,
    date,
    date
)

FROM PUBLIC, anon, authenticated;

GRANT EXECUTE

ON FUNCTION public.process_recurrence_rule(
    uuid,
    date,
    date
)

TO authenticated;

COMMIT;
