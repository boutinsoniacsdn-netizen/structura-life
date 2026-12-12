-- =====================================================
-- STRUCTURA LIFE
-- 052.11.4.8.1
-- Calendar Synchronization Permissions Diagnosis
-- =====================================================

WITH required_columns AS (

    SELECT unnest(ARRAY[
        'workspace_id',
        'calendar_id',
        'category_id',
        'task_id',
        'title',
        'description',
        'notes',
        'location',
        'event_type',
        'color',
        'icon',
        'timezone',
        'starts_at',
        'ends_at',
        'start_date',
        'end_date',
        'all_day',
        'status',
        'priority',
        'scheduling_mode',
        'is_locked',
        'preparation_minutes',
        'travel_before_minutes',
        'travel_after_minutes',
        'completed_at'
    ]) AS column_name

),

column_permissions AS (

    SELECT
        c.column_name,
        c.data_type,
        c.column_default,
        c.is_nullable,

        r.column_name IS NOT NULL
            AS required_by_sync_insert,

        has_column_privilege(
            'authenticated',
            'public.calendar_events',
            c.column_name,
            'INSERT'
        ) AS can_insert,

        has_column_privilege(
            'authenticated',
            'public.calendar_events',
            c.column_name,
            'UPDATE'
        ) AS can_update,

        has_column_privilege(
            'authenticated',
            'public.calendar_events',
            c.column_name,
            'SELECT'
        ) AS can_select

    FROM information_schema.columns AS c

    LEFT JOIN required_columns AS r
        ON r.column_name = c.column_name

    WHERE c.table_schema = 'public'
      AND c.table_name = 'calendar_events'

)

SELECT
    '01_column_permissions' AS section,
    column_name AS object_name,

    jsonb_build_object(
        'data_type', data_type,
        'default', column_default,
        'nullable', is_nullable,
        'required_by_sync_insert',
            required_by_sync_insert,
        'can_insert', can_insert,
        'can_update', can_update,
        'can_select', can_select,
        'diagnosis',
            CASE
                WHEN required_by_sync_insert
                     AND NOT can_insert
                THEN 'MISSING INSERT PERMISSION'
                ELSE 'OK'
            END
    )::text AS definition

FROM column_permissions

UNION ALL

SELECT
    '02_security_policies',
    policyname,

    jsonb_build_object(
        'command', cmd,
        'roles', roles,
        'using', qual,
        'with_check', with_check
    )::text

FROM pg_policies

WHERE schemaname = 'public'
  AND tablename = 'calendar_events'

UNION ALL

SELECT
    '03_triggers',
    t.tgname,
    pg_get_triggerdef(t.oid)

FROM pg_trigger AS t

JOIN pg_class AS c
    ON c.oid = t.tgrelid

JOIN pg_namespace AS n
    ON n.oid = c.relnamespace

WHERE n.nspname = 'public'
  AND c.relname = 'calendar_events'
  AND NOT t.tgisinternal

UNION ALL

SELECT
    '04_missing_insert_permissions',
    column_name,
    'Required by synchronization engine'

FROM column_permissions

WHERE required_by_sync_insert
  AND NOT can_insert

UNION ALL

SELECT
    '05_occurrence_link_permission',
    'calendar_event_id',

    has_column_privilege(
        'authenticated',
        'public.recurrence_occurrences',
        'calendar_event_id',
        'UPDATE'
    )::text

ORDER BY section, object_name;
