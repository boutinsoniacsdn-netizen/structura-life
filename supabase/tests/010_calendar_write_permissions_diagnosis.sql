-- =====================================================
-- STRUCTURA LIFE
-- 052.11.3.1 - Calendar Write Permissions Diagnosis
-- =====================================================

WITH diagnosis AS (

    -- =================================================
    -- TABLE PERMISSIONS
    -- =================================================

    SELECT
        '01_table_permissions'::text AS section,
        table_name::text AS table_name,
        privilege_type::text AS object_name,
        grantee::text AS role_name,
        is_grantable::text AS definition

    FROM information_schema.table_privileges

    WHERE table_schema = 'public'

        AND table_name IN (
            'calendars',
            'calendar_categories'
        )

        AND grantee IN (
            'authenticated',
            'anon',
            'PUBLIC'
        )

    UNION ALL

    -- =================================================
    -- COLUMN PERMISSIONS
    -- =================================================

    SELECT
        '02_column_permissions',
        table_name::text,
        column_name || ' - ' || privilege_type,
        grantee::text,
        is_grantable::text

    FROM information_schema.column_privileges

    WHERE table_schema = 'public'

        AND table_name IN (
            'calendars',
            'calendar_categories'
        )

        AND grantee IN (
            'authenticated',
            'anon',
            'PUBLIC'
        )

    UNION ALL

    -- =================================================
    -- ROW LEVEL SECURITY POLICIES
    -- =================================================

    SELECT
        '03_security_policies',
        tablename::text,
        policyname::text,
        array_to_string(roles, ', '),

        'COMMAND: ' || cmd

        || ' | USING: '
        || COALESCE(qual, 'none')

        || ' | WITH CHECK: '
        || COALESCE(with_check, 'none')

    FROM pg_policies

    WHERE schemaname = 'public'

        AND tablename IN (
            'calendars',
            'calendar_categories'
        )

    UNION ALL

    -- =================================================
    -- TABLE TRIGGERS
    -- =================================================

    SELECT
        '04_triggers',
        c.relname::text,
        t.tgname::text,
        'system',
        pg_get_triggerdef(t.oid)

    FROM pg_trigger AS t

    JOIN pg_class AS c
        ON c.oid = t.tgrelid

    JOIN pg_namespace AS n
        ON n.oid = c.relnamespace

    WHERE n.nspname = 'public'

        AND c.relname IN (
            'calendars',
            'calendar_categories'
        )

        AND t.tgisinternal = false

    UNION ALL

    -- =================================================
    -- EFFECTIVE INSERT PERMISSIONS
    -- =================================================

    SELECT
        '05_effective_insert_permissions',
        table_name::text,
        column_name::text,
        'authenticated',

        has_column_privilege(
            'authenticated',
            format(
                '%I.%I',
                table_schema,
                table_name
            ),
            column_name,
            'INSERT'
        )::text

    FROM information_schema.columns

    WHERE table_schema = 'public'

        AND table_name IN (
            'calendars',
            'calendar_categories'
        )

    UNION ALL

    -- =================================================
    -- EFFECTIVE DELETE PERMISSIONS
    -- =================================================

    SELECT
        '06_effective_delete_permissions',
        c.relname::text,
        'DELETE',
        'authenticated',

        has_table_privilege(
            'authenticated',
            c.oid,
            'DELETE'
        )::text

    FROM pg_class AS c

    JOIN pg_namespace AS n
        ON n.oid = c.relnamespace

    WHERE n.nspname = 'public'

        AND c.relname IN (
            'calendars',
            'calendar_categories'
        )

)

SELECT
    section,
    table_name,
    object_name,
    role_name,
    definition

FROM diagnosis

ORDER BY
    section,
    table_name,
    object_name,
    role_name;
