-- =====================================================
-- STRUCTURA LIFE
-- 052.4 - Calendar Foundations Verification
-- =====================================================

SELECT
    'calendar_table_exists' AS verification,
    EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'calendars'
    )::text AS result

UNION ALL

SELECT
    'total_workspaces',
    COUNT(*)::text
FROM public.workspaces

UNION ALL

SELECT
    'total_calendars',
    COUNT(*)::text
FROM public.calendars

UNION ALL

SELECT
    'total_default_calendars',
    COUNT(*)::text
FROM public.calendars
WHERE is_default = true

UNION ALL

SELECT
    'workspaces_without_default_calendar',
    COUNT(*)::text
FROM public.workspaces AS w
WHERE NOT EXISTS (
    SELECT 1
    FROM public.calendars AS c
    WHERE c.workspace_id = w.id
      AND c.is_default = true
)

UNION ALL

SELECT
    'workspaces_with_duplicate_defaults',
    COUNT(*)::text
FROM (
    SELECT workspace_id
    FROM public.calendars
    WHERE is_default = true
    GROUP BY workspace_id
    HAVING COUNT(*) > 1
) AS duplicates

UNION ALL

SELECT
    'calendar_rls_enabled',
    relrowsecurity::text
FROM pg_class
WHERE oid = 'public.calendars'::regclass

UNION ALL

SELECT
    'calendar_security_policies',
    COUNT(*)::text
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'calendars'

UNION ALL

SELECT
    'calendar_initialization_function_exists',
    (
        to_regprocedure(
            'public.initialize_workspace_calendar()'
        ) IS NOT NULL
    )::text

UNION ALL

SELECT
    'calendar_initialization_trigger_exists',
    EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'workspaces_initialize_calendar'
          AND tgrelid = 'public.workspaces'::regclass
          AND tgenabled IN ('O', 'A')
          AND NOT tgisinternal
    )::text

UNION ALL

SELECT
    'calendar_updated_at_trigger_exists',
    EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'calendars_set_updated_at'
          AND tgrelid = 'public.calendars'::regclass
          AND tgenabled IN ('O', 'A')
          AND NOT tgisinternal
    )::text

UNION ALL

SELECT
    'anonymous_table_permissions',
    COUNT(*)::text
FROM information_schema.table_privileges
WHERE table_schema = 'public'
  AND table_name = 'calendars'
  AND grantee IN ('anon', 'PUBLIC');
