BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.10.7.1 - Recurrence Date Calculation Engine
-- =====================================================

CREATE FUNCTION public.recurrence_date_matches(
    p_date date,
    p_start_date date,
    p_frequency text,
    p_interval integer,
    p_weekdays smallint[],
    p_month_days smallint[],
    p_months smallint[]
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
DECLARE

    v_day_difference integer;

    v_week_difference integer;

    v_month_difference integer;

    v_year_difference integer;

    v_weekday smallint;

    v_month_day smallint;

    v_month smallint;

BEGIN

    -- =================================================
    -- INPUT VALIDATION
    -- =================================================

    IF p_interval < 1 THEN
        RETURN false;
    END IF;

    IF p_date < p_start_date THEN
        RETURN false;
    END IF;

    IF p_frequency NOT IN (
        'daily',
        'weekly',
        'monthly',
        'yearly'
    ) THEN
        RETURN false;
    END IF;

    -- =================================================
    -- DATE COMPONENTS
    -- =================================================

    v_day_difference :=
        p_date - p_start_date;

    v_weekday :=
        EXTRACT(ISODOW FROM p_date)::smallint;

    v_month_day :=
        EXTRACT(DAY FROM p_date)::smallint;

    v_month :=
        EXTRACT(MONTH FROM p_date)::smallint;

    v_week_difference := (
        (
            p_date
            - (EXTRACT(ISODOW FROM p_date)::integer - 1)
        )
        -
        (
            p_start_date
            - (
                EXTRACT(ISODOW FROM p_start_date)::integer
                - 1
            )
        )
    ) / 7;

    v_year_difference :=
        EXTRACT(YEAR FROM p_date)::integer
        -
        EXTRACT(YEAR FROM p_start_date)::integer;

    v_month_difference :=
        v_year_difference * 12
        +
        EXTRACT(MONTH FROM p_date)::integer
        -
        EXTRACT(MONTH FROM p_start_date)::integer;

    -- =================================================
    -- MONTH FILTER
    -- =================================================

    IF cardinality(p_months) > 0
       AND NOT (v_month = ANY(p_months)) THEN

        RETURN false;

    END IF;

    -- =================================================
    -- WEEKDAY FILTER
    -- =================================================

    IF cardinality(p_weekdays) > 0
       AND NOT (v_weekday = ANY(p_weekdays)) THEN

        RETURN false;

    END IF;

    -- =================================================
    -- MONTH DAY FILTER
    -- =================================================

    IF cardinality(p_month_days) > 0
       AND NOT (v_month_day = ANY(p_month_days)) THEN

        RETURN false;

    END IF;

    -- =================================================
    -- DAILY RECURRENCE
    -- =================================================

    IF p_frequency = 'daily' THEN

        RETURN mod(
            v_day_difference,
            p_interval
        ) = 0;

    END IF;

    -- =================================================
    -- WEEKLY RECURRENCE
    -- =================================================

    IF p_frequency = 'weekly' THEN

        IF mod(
            v_week_difference,
            p_interval
        ) <> 0 THEN

            RETURN false;

        END IF;

        IF cardinality(p_weekdays) = 0 THEN

            RETURN v_weekday =
                EXTRACT(
                    ISODOW FROM p_start_date
                )::smallint;

        END IF;

        RETURN true;

    END IF;

    -- =================================================
    -- MONTHLY RECURRENCE
    -- =================================================

    IF p_frequency = 'monthly' THEN

        IF mod(
            v_month_difference,
            p_interval
        ) <> 0 THEN

            RETURN false;

        END IF;

        IF cardinality(p_month_days) = 0 THEN

            RETURN v_month_day =
                EXTRACT(
                    DAY FROM p_start_date
                )::smallint;

        END IF;

        RETURN true;

    END IF;

    -- =================================================
    -- YEARLY RECURRENCE
    -- =================================================

    IF p_frequency = 'yearly' THEN

        IF mod(
            v_year_difference,
            p_interval
        ) <> 0 THEN

            RETURN false;

        END IF;

        IF cardinality(p_months) = 0
           AND v_month <>
               EXTRACT(
                   MONTH FROM p_start_date
               )::smallint THEN

            RETURN false;

        END IF;

        IF cardinality(p_month_days) = 0
           AND v_month_day <>
               EXTRACT(
                   DAY FROM p_start_date
               )::smallint THEN

            RETURN false;

        END IF;

        RETURN true;

    END IF;

    RETURN false;

END;
$$;

-- =====================================================
-- SEASONAL WINDOW CALCULATION
-- =====================================================

CREATE FUNCTION public.recurrence_window_matches(
    p_date date,
    p_start_month smallint,
    p_start_day smallint,
    p_end_month smallint,
    p_end_day smallint
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
DECLARE

    v_date_value integer;

    v_start_value integer;

    v_end_value integer;

BEGIN

    IF p_start_month NOT BETWEEN 1 AND 12
       OR p_end_month NOT BETWEEN 1 AND 12
       OR p_start_day NOT BETWEEN 1 AND 31
       OR p_end_day NOT BETWEEN 1 AND 31 THEN

        RETURN false;

    END IF;

    v_date_value :=
        EXTRACT(MONTH FROM p_date)::integer * 100
        +
        EXTRACT(DAY FROM p_date)::integer;

    v_start_value :=
        p_start_month * 100 + p_start_day;

    v_end_value :=
        p_end_month * 100 + p_end_day;

    -- Standard annual window

    IF v_start_value <= v_end_value THEN

        RETURN v_date_value
            BETWEEN v_start_value
            AND v_end_value;

    END IF;

    -- Window crossing the end of the year

    RETURN
        v_date_value >= v_start_value
        OR
        v_date_value <= v_end_value;

END;
$$;

-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL
ON FUNCTION public.recurrence_date_matches(
    date,
    date,
    text,
    integer,
    smallint[],
    smallint[],
    smallint[]
)
FROM PUBLIC, anon, authenticated;

REVOKE ALL
ON FUNCTION public.recurrence_window_matches(
    date,
    smallint,
    smallint,
    smallint,
    smallint
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE
ON FUNCTION public.recurrence_date_matches(
    date,
    date,
    text,
    integer,
    smallint[],
    smallint[],
    smallint[]
)
TO authenticated;

GRANT EXECUTE
ON FUNCTION public.recurrence_window_matches(
    date,
    smallint,
    smallint,
    smallint,
    smallint
)
TO authenticated;

COMMIT;
