-- ============================================================
-- STRUCTURA LIFE
-- 020.1 - Task Completion History Inspection
-- ============================================================

WITH inspected_tables AS (
    SELECT unnest(ARRAY[
        'tasks',
        'recurrence_occurrences',
        'task_completion_history'
    ]) AS table_name
),

inspection AS (

    -- 01. Table columns

    SELECT
        '01_columns' AS section,
        c.table_name::text AS table_name,
        c.column_name::text AS object_name,
        jsonb_build_object(
            'data_type', c.data_type,
            'nullable', c.is_nullable,
            'default', c.column_default,
            'can_select', has_column_privilege(
                'authenticated',
                format('public.%I', c.table_name),
                c.column_name,
                'SELECT'
            ),
            'can_insert', has_column_privilege(
                'authenticated',
                format('public.%I', c.table_name),
                c.column_name,
                'INSERT'
            ),
            'can_update', has_column_privilege(
                'authenticated',
                format('public.%I', c.table_name),
                c.column_name,
                'UPDATE'
            )
        )::text AS definition

    FROM information_schema.columns c

    WHERE c.table_schema = 'public'
      AND c.table_name IN (
          SELECT table_name
          FROM inspected_tables
      )

    UNION ALL

    -- 02. Constraints

    SELECT
        '02_constraints',
        t.relname::text,
        c.conname::text,
        pg_get_constraintdef(c.oid)

    FROM pg_constraint c

    JOIN pg_class t
        ON t.oid = c.conrelid

    JOIN pg_namespace n
        ON n.oid = t.relnamespace

    WHERE n.nspname = 'public'
      AND t.relname IN (
          SELECT table_name
          FROM inspected_tables
      )

    UNION ALL

    -- 03. Security policies

    SELECT
        '03_security_policies',
        p.tablename::text,
        p.policyname::text,
        jsonb_build_object(
            'command', p.cmd,
            'roles', p.roles,
            'using', p.qual,
            'with_check', p.with_check
        )::text

    FROM pg_policies p

    WHERE p.schemaname = 'public'
      AND p.tablename IN (
          SELECT table_name
          FROM inspected_tables
      )

    UNION ALL

    -- 04. Triggers

    SELECT
        '04_triggers',
        t.relname::text,
        tr.tgname::text,
        pg_get_triggerdef(tr.oid)

    FROM pg_trigger tr

    JOIN pg_class t
        ON t.oid = tr.tgrelid

    JOIN pg_namespace n
        ON n.oid = t.relnamespace

    WHERE n.nspname = 'public'
      AND tr.tgisinternal = false
      AND t.relname IN (
          SELECT table_name
          FROM inspected_tables
      )

    UNION ALL

    -- 05. Completion functions

    SELECT
        '05_functions',
        'public',
        p.proname::text,
        pg_get_functiondef(p.oid)

    FROM pg_proc p

    JOIN pg_namespace n
        ON n.oid = p.pronamespace

    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND (
          p.proname ILIKE '%complet%'
          OR p.proname ILIKE '%history%'
          OR p.oid IN (
              SELECT tr.tgfoid
              FROM pg_trigger tr
              JOIN pg_class t
                  ON t.oid = tr.tgrelid
              JOIN pg_namespace tn
                  ON tn.oid = t.relnamespace
              WHERE tn.nspname = 'public'
                AND tr.tgisinternal = false
                AND t.relname IN (
                    SELECT table_name
                    FROM inspected_tables
                )
          )
      )

    UNION ALL

    -- 06. Indexes

    SELECT
        '06_indexes',
        i.tablename::text,
        i.indexname::text,
        i.indexdef::text

    FROM pg_indexes i

    WHERE i.schemaname = 'public'
      AND i.tablename IN (
          SELECT table_name
          FROM inspected_tables
      )
)

SELECT
    section,
    table_name,
    object_name,
    definition

FROM inspection

ORDER BY
    section,
    table_name,
    object_name;

-- ============================================================
-- END OF INSPECTION
-- ============================================================
