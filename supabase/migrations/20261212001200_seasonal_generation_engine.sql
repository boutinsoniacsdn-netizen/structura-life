BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- SEASONAL GENERATION ENGINE
-- =====================================================

CREATE OR REPLACE FUNCTION public.recurrence_window_matches(
    p_window_type text,
    p_date date,
    p_start_date date,
    p_end_date date,
    p_start_month smallint,
    p_start_day smallint,
    p_end_month smallint,
    p_end_day smallint
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO ''
AS $function$
DECLARE
    v_current_day integer;
    v_start_day integer;
    v_end_day integer;
BEGIN
    IF p_date IS NULL OR NOT isfinite(p_date) THEN
        RETURN false;
    END IF;

    -- Fixed date window.

    IF p_window_type <> 'annual' THEN

        IF p_start_date IS NULL
           OR p_end_date IS NULL THEN
            RETURN false;
        END IF;

        RETURN p_date BETWEEN p_start_date
                          AND p_end_date;

    END IF;

    -- Annual recurring window.

    IF p_start_month IS NULL
       OR p_start_day IS NULL
       OR p_end_month IS NULL
       OR p_end_day IS NULL THEN

        RETURN false;

    END IF;

    v_current_day :=
        EXTRACT(MONTH FROM p_date)::integer * 100
        + EXTRACT(DAY FROM p_date)::integer;

    v_start_day :=
        p_start_month * 100 + p_start_day;

    v_end_day :=
        p_end_month * 100 + p_end_day;

    -- Standard seasonal window.

    IF v_start_day <= v_end_day THEN

        RETURN v_current_day BETWEEN v_start_day
                                 AND v_end_day;

    END IF;

    -- Window crossing December and January.

    RETURN v_current_day >= v_start_day
        OR v_current_day <= v_end_day;

END;
$function$;


-- =====================================================
-- FUNCTION PERMISSIONS
-- =====================================================

REVOKE ALL ON FUNCTION public.recurrence_window_matches(
    text,
    date,
    date,
    date,
    smallint,
    smallint,
    smallint,
    smallint
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.recurrence_window_matches(
    text,
    date,
    date,
    date,
    smallint,
    smallint,
    smallint,
    smallint
) TO authenticated;


-- =====================================================
-- RECURRENCE GENERATION ENGINE
-- =====================================================

CREATE OR REPLACE FUNCTION public.generate_recurrence_occurrences(
    p_rule_id uuid,
    p_from_date date,
    p_to_date date
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
    v_rule public.recurrence_rules%ROWTYPE;

    v_slot record;

    v_date date;
    v_first_date date;
    v_last_date date;

    v_title text;
    v_description text;

    v_estimated_minutes integer;
    v_duration integer;

    v_occurrence_key text;

    v_starts_at timestamptz;
    v_ends_at timestamptz;

    v_inserted integer := 0;
    v_affected integer := 0;

    v_existing_count bigint;

    v_has_slots boolean;
    v_has_windows boolean;

    v_window_id uuid;

BEGIN

    -- =================================================
    -- AUTHENTICATION
    -- =================================================

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
    END IF;


    -- =================================================
    -- INPUT VALIDATION
    -- =================================================

    IF p_rule_id IS NULL
       OR p_from_date IS NULL
       OR p_to_date IS NULL THEN

        RAISE EXCEPTION
            'INVALID_GENERATION_PARAMETERS';

    END IF;

    IF NOT isfinite(p_from_date)
       OR NOT isfinite(p_to_date) THEN

        RAISE EXCEPTION
            'INVALID_GENERATION_DATES';

    END IF;

    IF p_to_date < p_from_date THEN

        RAISE EXCEPTION
            'INVALID_GENERATION_DATE_RANGE';

    END IF;

    IF p_to_date - p_from_date > 366 THEN

        RAISE EXCEPTION
            'GENERATION_RANGE_TOO_LARGE';

    END IF;


    -- =================================================
    -- LOAD RECURRENCE RULE
    -- =================================================

    SELECT r.*
    INTO v_rule

    FROM public.recurrence_rules AS r

    JOIN public.workspaces AS w
      ON w.id = r.workspace_id

    WHERE r.id = p_rule_id
      AND w.owner_id = auth.uid()

    FOR UPDATE OF r;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'RECURRENCE_RULE_NOT_FOUND';

    END IF;

    IF NOT v_rule.is_active
       OR v_rule.is_paused THEN

        RETURN 0;

    END IF;


    -- =================================================
    -- SUPPORTED RECURRENCE MODES
    -- =================================================

    IF v_rule.recurrence_basis <> 'calendar' THEN

        RAISE EXCEPTION
            'COMPLETION_BASED_GENERATION_NOT_IMPLEMENTED';

    END IF;

    IF v_rule.scheduling_mode <> 'automatic' THEN

        RAISE EXCEPTION
            'GENERATION_MODE_NOT_IMPLEMENTED';

    END IF;


    -- =================================================
    -- DETECT ACTIVE SEASONAL WINDOWS
    -- =================================================

    SELECT EXISTS (

        SELECT 1

        FROM public.recurrence_windows AS rw

        WHERE rw.workspace_id = v_rule.workspace_id
          AND rw.recurrence_rule_id = v_rule.id
          AND rw.is_active = true

    )
    INTO v_has_windows;


    -- =================================================
    -- TIMEZONE VALIDATION
    -- =================================================

    IF NOT EXISTS (

        SELECT 1

        FROM pg_catalog.pg_timezone_names AS tz

        WHERE tz.name = v_rule.timezone

    ) THEN

        RAISE EXCEPTION
            'INVALID_RECURRENCE_TIMEZONE';

    END IF;


    -- =================================================
    -- LOAD SOURCE INFORMATION
    -- =================================================

    IF v_rule.task_id IS NOT NULL THEN

        SELECT
            t.title,
            t.description,
            t.estimated_minutes

        INTO
            v_title,
            v_description,
            v_estimated_minutes

        FROM public.tasks AS t

        WHERE t.workspace_id = v_rule.workspace_id
          AND t.id = v_rule.task_id
          AND t.is_archived = false;

        IF NOT FOUND THEN
            RETURN 0;
        END IF;

    ELSE

        SELECT
            e.title,
            e.description

        INTO
            v_title,
            v_description

        FROM public.calendar_events AS e

        WHERE e.workspace_id = v_rule.workspace_id
          AND e.id = v_rule.event_id;

        IF NOT FOUND THEN
            RETURN 0;
        END IF;

        v_estimated_minutes := 0;

    END IF;

    v_description :=
        COALESCE(v_description, '');

    v_estimated_minutes :=
        COALESCE(v_estimated_minutes, 0);


    -- =================================================
    -- CALCULATE GENERATION RANGE
    -- =================================================

    v_first_date := GREATEST(
        p_from_date,
        v_rule.start_date
    );

    v_last_date := LEAST(
        p_to_date,
        COALESCE(
            v_rule.end_date,
            p_to_date
        )
    );

    IF v_last_date < v_first_date THEN
        RETURN 0;
    END IF;


    -- =================================================
    -- EXISTING OCCURRENCES
    -- =================================================

    SELECT count(*)
    INTO v_existing_count

    FROM public.recurrence_occurrences AS o

    WHERE o.workspace_id = v_rule.workspace_id
      AND o.recurrence_rule_id = v_rule.id;


    -- =================================================
    -- CHECK CONFIGURED TIME SLOTS
    -- =================================================

    SELECT EXISTS (

        SELECT 1

        FROM public.recurrence_time_slots AS s

        WHERE s.workspace_id = v_rule.workspace_id
          AND s.recurrence_rule_id = v_rule.id

    )
    INTO v_has_slots;


    -- =================================================
    -- GENERATION LOOP
    -- =================================================

    v_date := v_first_date;

    WHILE v_date <= v_last_date LOOP

        IF v_rule.max_occurrences IS NOT NULL
           AND v_existing_count >=
               v_rule.max_occurrences THEN

            RETURN v_inserted;

        END IF;


        -- =============================================
        -- CHECK RECURRENCE DATE
        -- =============================================

        IF NOT public.recurrence_date_matches(
            v_date,
            v_rule.start_date,
            v_rule.frequency,
            v_rule.interval_value,
            v_rule.weekdays,
            v_rule.month_days,
            v_rule.months
        ) THEN

            v_date := v_date + 1;

            CONTINUE;

        END IF;


        -- =============================================
        -- CHECK SEASONAL WINDOWS
        -- =============================================

        v_window_id := NULL;

        IF v_has_windows THEN

            SELECT rw.id
            INTO v_window_id

            FROM public.recurrence_windows AS rw

            WHERE rw.workspace_id =
                  v_rule.workspace_id

              AND rw.recurrence_rule_id =
                  v_rule.id

              AND rw.is_active = true

              AND public.recurrence_window_matches(
                  rw.window_type,
                  v_date,
                  rw.start_date,
                  rw.end_date,
                  rw.start_month,
                  rw.start_day,
                  rw.end_month,
                  rw.end_day
              )

            ORDER BY
                rw.sort_order,
                rw.id

            LIMIT 1;

            IF v_window_id IS NULL THEN

                v_date := v_date + 1;

                CONTINUE;

            END IF;

        END IF;


        -- =============================================
        -- GENERATE WITH TIME SLOTS
        -- =============================================

        IF v_has_slots THEN

            FOR v_slot IN

                SELECT s.*

                FROM public.recurrence_time_slots AS s

                WHERE s.workspace_id =
                      v_rule.workspace_id

                  AND s.recurrence_rule_id =
                      v_rule.id

                  AND s.is_active = true

                  AND (
                      cardinality(s.weekdays) = 0

                      OR EXTRACT(
                          ISODOW FROM v_date
                      )::smallint = ANY(s.weekdays)
                  )

                ORDER BY
                    s.preferred_time,
                    s.sort_order,
                    s.id

            LOOP

                IF v_rule.max_occurrences IS NOT NULL
                   AND v_existing_count >=
                       v_rule.max_occurrences THEN

                    RETURN v_inserted;

                END IF;


                -- Stable occurrence identity.

                v_occurrence_key :=
                    to_char(v_date, 'YYYY-MM-DD')
                    || ':'
                    || v_slot.id::text;


                -- Duration.

                v_duration := COALESCE(
                    v_slot.duration_minutes,
                    v_estimated_minutes
                );

                v_starts_at := NULL;
                v_ends_at := NULL;

                IF v_duration > 0 THEN

                    v_starts_at := (
                        v_date + v_slot.preferred_time
                    ) AT TIME ZONE v_rule.timezone;

                    v_ends_at :=
                        v_starts_at
                        + make_interval(
                            mins => v_duration
                        );

                END IF;


                -- Insert occurrence.

                INSERT INTO public.recurrence_occurrences (

                    workspace_id,
                    recurrence_rule_id,
                    time_slot_id,
                    window_id,
                    occurrence_key,
                    original_date,
                    original_time,
                    scheduled_date,
                    scheduled_time,
                    starts_at,
                    ends_at,
                    timezone,
                    title,
                    description,
                    status,
                    generation_mode,
                    estimated_minutes

                )
                VALUES (

                    v_rule.workspace_id,
                    v_rule.id,
                    v_slot.id,
                    v_window_id,
                    v_occurrence_key,
                    v_date,
                    v_slot.preferred_time,
                    v_date,
                    v_slot.preferred_time,
                    v_starts_at,
                    v_ends_at,
                    v_rule.timezone,
                    v_title,
                    v_description,
                    'scheduled',
                    'automatic',
                    v_duration

                )

                ON CONFLICT (
                    workspace_id,
                    recurrence_rule_id,
                    occurrence_key
                )

                DO NOTHING;

                GET DIAGNOSTICS
                    v_affected = ROW_COUNT;

                v_inserted :=
                    v_inserted + v_affected;

                v_existing_count :=
                    v_existing_count + v_affected;

            END LOOP;

        ELSE


            -- =========================================
            -- GENERATE WITHOUT TIME SLOTS
            -- =========================================

            v_occurrence_key :=
                to_char(v_date, 'YYYY-MM-DD')
                || ':default';

            INSERT INTO public.recurrence_occurrences (

                workspace_id,
                recurrence_rule_id,
                window_id,
                occurrence_key,
                original_date,
                scheduled_date,
                timezone,
                title,
                description,
                status,
                generation_mode,
                estimated_minutes

            )
            VALUES (

                v_rule.workspace_id,
                v_rule.id,
                v_window_id,
                v_occurrence_key,
                v_date,
                v_date,
                v_rule.timezone,
                v_title,
                v_description,
                'scheduled',
                'automatic',
                v_estimated_minutes

            )

            ON CONFLICT (
                workspace_id,
                recurrence_rule_id,
                occurrence_key
            )

            DO NOTHING;

            GET DIAGNOSTICS
                v_affected = ROW_COUNT;

            v_inserted :=
                v_inserted + v_affected;

            v_existing_count :=
                v_existing_count + v_affected;

        END IF;

        v_date := v_date + 1;

    END LOOP;

    RETURN v_inserted;

END;
$function$;


-- =====================================================
-- GENERATION ENGINE PERMISSIONS
-- =====================================================

REVOKE ALL ON FUNCTION public.generate_recurrence_occurrences(
    uuid,
    date,
    date
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.generate_recurrence_occurrences(
    uuid,
    date,
    date
) TO authenticated;


COMMIT;
