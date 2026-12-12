-- ============================================================
-- STRUCTURA LIFE
-- 020.2 - Task Completion Automation Inspection
-- ============================================================

-- 01. Table architecture

SELECT
    '01_columns' AS section,
    table_name,
    column_name AS object_name,
    jsonb_build_object(
        'data_type', data_type,
        'nullable', is_nullable,
        'default', column_default,
        'can_insert', has_column_privilege(
            'authenticated',
            format('%I.%I', table_schema, table_name),
            column_name,
            'INSERT'
        ),
        'can_update', has_column_privilege(
            'authenticated',
            format('%I.%I', table_schema, table_name),
            column_name,
            'UPDATE'
        )
    )::text AS definition
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name IN (
    'tasks',
    'recurrence_occurrences',
    'task_completion_history'
)

UNION ALL

-- 02. Existing constraints

SELECT
    '02_constraints',
    c.relname,
    con.conname,
    pg_get_constraintdef(con.oid)
FROM pg_constraint con
JOIN pg_class c
    ON c.oid = con.conrelid
JOIN pg_namespace n
    ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
AND c.relname IN (
    'tasks',
    'recurrence_occurrences',
    'task_completion_history'
)

UNION ALL

-- 03. Existing triggers

SELECT
    '03_triggers',
    c.relname,
    t.tgname,
    pg_get_triggerdef(t.oid)
FROM pg_trigger t
JOIN pg_class c
    ON c.oid = t.tgrelid
JOIN pg_namespace n
    ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
AND NOT t.tgisinternal
AND c.relname IN (
    'tasks',
    'recurrence_occurrences',
    'task_completion_history',
    'calendar_events'
)

UNION ALL

-- 04. Trigger function definitions

SELECT DISTINCT
    '04_trigger_functions',
    c.relname,
    p.proname,
    pg_get_functiondef(p.oid)
FROM pg_trigger t
JOIN pg_class c
    ON c.oid = t.tgrelid
JOIN pg_namespace n
    ON n.oid = c.relnamespace
JOIN pg_proc p
    ON p.oid = t.tgfoid
WHERE n.nspname = 'public'
AND NOT t.tgisinternal
AND c.relname IN (
    'tasks',
    'recurrence_occurrences',
    'task_completion_history',
    'calendar_events'
)

UNION ALL

-- 05. Security policies

SELECT
    '05_security_policies',
    tablename,
    policyname,
    jsonb_build_object(
        'command', cmd,
        'roles', roles,
        'using', qual,
        'with_check', with_check
    )::text
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN (
    'tasks',
    'recurrence_occurrences',
    'task_completion_history'
)

UNION ALL

-- 06. Synchronization functions

SELECT
    '06_engine_functions',
    'recurrence_engine',
    p.proname,
    pg_get_functiondef(p.oid)
FROM pg_proc p
JOIN pg_namespace n
    ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
AND p.proname IN (
    'sync_recurrence_occurrence',
    'sync_recurrence_calendar',
    'process_recurrence_rule'
)

ORDER BY
    section,
    table_name,
    object_name;

-- ============================================================
-- END OF INSPECTION
-- ============================================================
