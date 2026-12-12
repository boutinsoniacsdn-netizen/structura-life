-- =====================================================
-- STRUCTURA LIFE
-- 052.11.4.8.2
-- Calendar Synchronization Engine Inspection
-- =====================================================

SELECT
    n.nspname AS schema_name,
    p.proname AS function_name,

    pg_get_function_identity_arguments(p.oid)
        AS arguments,

    pg_get_function_result(p.oid)
        AS return_type,

    CASE
        WHEN p.prosecdef
        THEN 'SECURITY DEFINER'
        ELSE 'SECURITY INVOKER'
    END AS security_mode,

    pg_get_functiondef(p.oid)
        AS function_definition

FROM pg_proc AS p

JOIN pg_namespace AS n
    ON n.oid = p.pronamespace

WHERE n.nspname = 'public'

AND p.proname IN (
    'manage_calendar_event_completion',
    'sync_recurrence_occurrence',
    'sync_recurrence_calendar',
    'process_recurrence_rule'
)

ORDER BY p.proname;
