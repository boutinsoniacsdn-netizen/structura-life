SELECT
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS arguments,
    pg_get_function_result(p.oid) AS return_type,
    p.prosecdef AS security_definer,
    pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n
    ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
AND p.proname IN (
    'recurrence_date_matches',
    'generate_recurrence_occurrences',
    'apply_recurrence_exception',
    'apply_pending_recurrence_exceptions',
    'sync_recurrence_occurrence',
    'sync_recurrence_calendar',
    'process_recurrence_rule'
)
ORDER BY p.proname;
