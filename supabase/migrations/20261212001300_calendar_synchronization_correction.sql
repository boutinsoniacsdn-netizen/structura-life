-- =====================================================
-- STRUCTURA LIFE
-- 052.11.4.8.3
-- Calendar Synchronization Engine Correction
-- =====================================================

BEGIN;

DO $migration$
DECLARE

    v_original_definition text;

    v_corrected_definition text;

    v_function_oid oid;

    v_pattern text;

    v_match_count integer;

BEGIN

    -- =================================================
    -- LOCATE EXISTING FUNCTION
    -- =================================================

    v_function_oid :=
        to_regprocedure(
            'public.sync_recurrence_occurrence(uuid)'
        );

    IF v_function_oid IS NULL THEN

        RAISE EXCEPTION
            'CALENDAR_SYNC_FUNCTION_NOT_FOUND';

    END IF;

    -- =================================================
    -- LOAD EXISTING DEFINITION
    -- =================================================

    SELECT pg_get_functiondef(v_function_oid)

    INTO v_original_definition;

    IF v_original_definition IS NULL THEN

        RAISE EXCEPTION
            'CALENDAR_SYNC_DEFINITION_NOT_FOUND';

    END IF;

    v_corrected_definition :=
        v_original_definition;

    -- =================================================
    -- REMOVE DIRECT UPDATE OF COMPLETED_AT
    -- =================================================

    v_pattern :=
        'completed_at[[:space:]]*=[[:space:]]*v_completed_at[[:space:]]*,';

    SELECT count(*)::integer

    INTO v_match_count

    FROM regexp_matches(
        v_corrected_definition,
        v_pattern,
        'g'
    );

    IF v_match_count <> 1 THEN

        RAISE EXCEPTION
            'UNEXPECTED_COMPLETED_AT_UPDATE_COUNT: %',
            v_match_count;

    END IF;

    v_corrected_definition :=
        regexp_replace(
            v_corrected_definition,
            v_pattern,
            ''
        );

    -- =================================================
    -- REMOVE COMPLETED_AT FROM INSERT COLUMN LIST
    -- =================================================

    v_pattern :=
        'travel_after_minutes[[:space:]]*,[[:space:]]*completed_at[[:space:]]*\)';

    SELECT count(*)::integer

    INTO v_match_count

    FROM regexp_matches(
        v_corrected_definition,
        v_pattern,
        'g'
    );

    IF v_match_count <> 1 THEN

        RAISE EXCEPTION
            'UNEXPECTED_COMPLETED_AT_INSERT_COLUMN_COUNT: %',
            v_match_count;

    END IF;

    v_corrected_definition :=
        regexp_replace(
            v_corrected_definition,
            v_pattern,
            'travel_after_minutes)'
        );

    -- =================================================
    -- REMOVE COMPLETED_AT FROM INSERT VALUES
    -- =================================================

    v_pattern :=
        'v_travel_after_minutes[[:space:]]*,[[:space:]]*v_completed_at[[:space:]]*\)';

    SELECT count(*)::integer

    INTO v_match_count

    FROM regexp_matches(
        v_corrected_definition,
        v_pattern,
        'g'
    );

    IF v_match_count <> 1 THEN

        RAISE EXCEPTION
            'UNEXPECTED_COMPLETED_AT_INSERT_VALUE_COUNT: %',
            v_match_count;

    END IF;

    v_corrected_definition :=
        regexp_replace(
            v_corrected_definition,
            v_pattern,
            'v_travel_after_minutes)'
        );

    -- =================================================
    -- VALIDATE CORRECTION
    -- =================================================

    IF v_corrected_definition =
       v_original_definition THEN

        RAISE EXCEPTION
            'CALENDAR_SYNC_CORRECTION_NOT_APPLIED';

    END IF;

    -- =================================================
    -- APPLY CORRECTED FUNCTION
    -- =================================================

    EXECUTE v_corrected_definition;

    -- =================================================
    -- VERIFY SECURITY MODE
    -- =================================================

    IF EXISTS (

        SELECT 1

        FROM pg_proc

        WHERE oid = v_function_oid

          AND prosecdef = true

    ) THEN

        RAISE EXCEPTION
            'UNEXPECTED_SECURITY_DEFINER_MODE';

    END IF;

    -- =================================================
    -- VERIFY PROTECTED COLUMN PERMISSIONS
    -- =================================================

    IF has_column_privilege(
        'authenticated',
        'public.calendar_events',
        'completed_at',
        'INSERT'
    ) THEN

        RAISE EXCEPTION
            'COMPLETED_AT_INSERT_PERMISSION_NOT_PROTECTED';

    END IF;

    IF has_column_privilege(
        'authenticated',
        'public.calendar_events',
        'completed_at',
        'UPDATE'
    ) THEN

        RAISE EXCEPTION
            'COMPLETED_AT_UPDATE_PERMISSION_NOT_PROTECTED';

    END IF;

    RAISE NOTICE
        'Calendar synchronization engine corrected successfully';

END;
$migration$;

COMMIT;
