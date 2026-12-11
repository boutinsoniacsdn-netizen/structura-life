-- =====================================================
-- STRUCTURA LIFE
-- 052.7 - Calendar Categories Verification
-- =====================================================

SELECT
    'calendar_categories_table_exists' AS verification,
    EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'calendar_categories'
    )::text AS result

UNION ALL

SELECT
    'total_workspaces',
    COUNT(*)::text
FROM public.workspaces

UNION ALL

SELECT
    'total_calendar_categories',
    COUNT(*)::text
FROM public.calendar_categories

UNION ALL

SELECT
    'workspaces_with_20_categories',
    COUNT(*)::text
FROM (
    SELECT workspace_id
    FROM public.calendar_categories
    GROUP BY workspace_id
    HAVING COUNT(*) = 20
) AS initialized_workspaces

UNION ALL

SELECT
    'workspaces_without_categories',
    COUNT(*)::text
FROM public.workspaces AS w
WHERE NOT EXISTS (
    SELECT 1
    FROM public.calendar_categories AS c
    WHERE c.workspace_id = w.id
)

UNION ALL

SELECT
    'categories_with_invalid_colors',
    COUNT(*)::text
FROM public.calendar_categories
WHERE color !~ '^#[0-9A-Fa-f]{6}$'

UNION ALL

SELECT
    'categories_with_empty_names',
    COUNT(*)::text
FROM public.calendar_categories
WHERE btrim(name) = ''

UNION ALL

SELECT
    'duplicate_active_category_names',
    COUNT(*)::text
FROM (
    SELECT
        workspace_id,
        lower(btrim(name))
    FROM public.calendar_categories
    WHERE is_archived = false
    GROUP BY
        workspace_id,
        lower(btrim(name))
    HAVING COUNT(*) > 1
) AS duplicates

UNION ALL

SELECT
    'archived_categories',
    COUNT(*)::text
FROM public.calendar_categories
WHERE is_archived = true

UNION ALL

SELECT
    'calendar_categories_rls_enabled',
    relrowsecurity::text
FROM pg_class
WHERE oid = 'public.calendar_categories'::regclass

UNION ALL

SELECT
    'calendar_categories_security_policies',
    COUNT(*)::text
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'calendar_categories'

UNION ALL

SELECT
    'category_seed_function_exists',
    (
        to_regprocedure(
            'public.seed_workspace_calendar_categories(uuid)'
        ) IS NOT NULL
    )::text

UNION ALL

SELECT
    'category_initialization_function_exists',
    (
        to_regprocedure(
            'public.initialize_workspace_calendar_categories()'
        ) IS NOT NULL
    )::text

UNION ALL

SELECT
    'category_initialization_trigger_exists',
    EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname =
            'workspaces_initialize_calendar_categories'
          AND tgrelid = 'public.workspaces'::regclass
          AND tgenabled IN ('O', 'A')
          AND NOT tgisinternal
    )::text

UNION ALL

SELECT
    'category_updated_at_trigger_exists',
    EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname =
            'calendar_categories_set_updated_at'
          AND tgrelid =
            'public.calendar_categories'::regclass
          AND tgenabled IN ('O', 'A')
          AND NOT tgisinternal
    )::text

UNION ALL

SELECT
    'anonymous_table_permissions',
    COUNT(*)::text
FROM information_schema.table_privileges
WHERE table_schema = 'public'
  AND table_name = 'calendar_categories'
  AND grantee IN ('anon', 'PUBLIC')

UNION ALL

SELECT
    'anonymous_column_permissions',
    COUNT(*)::text
FROM information_schema.column_privileges
WHERE table_schema = 'public'
  AND table_name = 'calendar_categories'
  AND grantee IN ('anon', 'PUBLIC');
