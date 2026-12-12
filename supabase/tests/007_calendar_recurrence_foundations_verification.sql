-- =====================================================
-- STRUCTURA LIFE
-- 052.11.1 - Calendar and Recurrence Foundations
-- Verification
-- =====================================================

WITH expected_tables(table_name) AS (

    VALUES

        ('calendars'),
        ('calendar_categories'),
        ('calendar_events'),
        ('tasks'),
        ('recurrence_rules'),
        ('recurrence_time_slots'),
        ('recurrence_windows'),
        ('recurrence_occurrences'),
        ('recurrence_exceptions'),
        ('task_completion_history')

),

expected_functions(signature) AS (

    VALUES

        ('public.generate_recurrence_occurrences(uuid,date,date)'),
        ('public.apply_recurrence_exception(uuid)'),
        ('public.apply_pending_recurrence_exceptions(uuid)'),
        ('public.sync_recurrence_occurrence(uuid)'),
        ('public.sync_recurrence_calendar(uuid,date,date)'),
        ('public.process_recurrence_rule(uuid,date,date)')

),

table_information AS (

    SELECT

        e.table_name,

        c.oid AS table_oid,

        COALESCE(c.relrowsecurity, false)
            AS rls_enabled

    FROM expected_tables AS e

    LEFT JOIN pg_namespace AS n

        ON n.nspname = 'public'

    LEFT JOIN pg_class AS c

        ON c.relnamespace = n.oid

        AND c.relname = e.table_name

        AND c.relkind IN ('r', 'p')

),

function_information AS (

    SELECT

        e.signature,

        to_regprocedure(e.signature)::oid
            AS function_oid

    FROM expected_functions AS e

),

verification AS (

    -- =================================================
    -- TABLE EXISTENCE
    -- =================================================

    SELECT

        '01_tables' AS section,

        table_name AS verification,

        (table_oid IS NOT NULL)::text AS result

    FROM table_information

    UNION ALL

    -- =================================================
    -- ROW LEVEL SECURITY
    -- =================================================

    SELECT

        '02_rls',

        table_name,

        rls_enabled::text

    FROM table_information

    UNION ALL

    -- =================================================
    -- SECURITY POLICIES
    -- =================================================

    SELECT

        '03_policies',

        t.table_name,

        count(p.policyname)::text

    FROM table_information AS t

    LEFT JOIN pg_policies AS p

        ON p.schemaname = 'public'

        AND p.tablename = t.table_name

    GROUP BY t.table_name

    UNION ALL

    -- =================================================
    -- TABLE TRIGGERS
    -- =================================================

    SELECT

        '04_triggers',

        t.table_name,

        count(g.oid)::text

    FROM table_information AS t

    LEFT JOIN pg_trigger AS g

        ON g.tgrelid = t.table_oid

        AND g.tgisinternal = false

        AND g.tgenabled <> 'D'

    GROUP BY t.table_name

    UNION ALL

    -- =================================================
    -- FUNCTION EXISTENCE
    -- =================================================

    SELECT

        '05_functions',

        signature,

        (function_oid IS NOT NULL)::text

    FROM function_information

    UNION ALL

    -- =================================================
    -- DATE CALCULATION ENGINE
    -- =================================================

    SELECT

        '05_functions',

        'recurrence_date_matches',

        EXISTS (

            SELECT 1

            FROM pg_proc AS p

            JOIN pg_namespace AS n

                ON n.oid = p.pronamespace

            WHERE n.nspname = 'public'

                AND p.proname =
                    'recurrence_date_matches'

        )::text

    UNION ALL

    -- =================================================
    -- ANONYMOUS TABLE PERMISSIONS
    -- =================================================

    SELECT

        '06_anonymous_security',

        'anonymous_table_permissions',

        count(*)::text

    FROM table_information AS t

    CROSS JOIN (

        VALUES

            ('SELECT'),
            ('INSERT'),
            ('UPDATE'),
            ('DELETE'),
            ('TRUNCATE'),
            ('REFERENCES'),
            ('TRIGGER')

    ) AS p(privilege)

    WHERE has_table_privilege(

        'anon',

        t.table_oid,

        p.privilege

    )

    UNION ALL

    -- =================================================
    -- ANONYMOUS COLUMN PERMISSIONS
    -- =================================================

    SELECT

        '06_anonymous_security',

        'anonymous_column_permissions',

        count(*)::text

    FROM table_information AS t

    JOIN pg_attribute AS a

        ON a.attrelid = t.table_oid

        AND a.attnum > 0

        AND a.attisdropped = false

    CROSS JOIN (

        VALUES

            ('SELECT'),
            ('INSERT'),
            ('UPDATE'),
            ('REFERENCES')

    ) AS p(privilege)

    WHERE has_column_privilege(

        'anon',

        t.table_oid,

        a.attnum,

        p.privilege

    )

    UNION ALL

    -- =================================================
    -- ANONYMOUS FUNCTION EXECUTION
    -- =================================================

    SELECT

        '06_anonymous_security',

        signature,

        has_function_privilege(

            'anon',

            function_oid,

            'EXECUTE'

        )::text

    FROM function_information

    UNION ALL

    -- =================================================
    -- AUTHENTICATED FUNCTION EXECUTION
    -- =================================================

    SELECT

        '07_authenticated_permissions',

        signature,

        has_function_privilege(

            'authenticated',

            function_oid,

            'EXECUTE'

        )::text

    FROM function_information

    UNION ALL

    -- =================================================
    -- EXCEPTION APPLICATION TRACKING
    -- =================================================

    SELECT

        '08_engine_integrity',

        'exception_applied_at_column',

        EXISTS (

            SELECT 1

            FROM information_schema.columns

            WHERE table_schema = 'public'

                AND table_name =
                    'recurrence_exceptions'

                AND column_name = 'applied_at'

                AND data_type =
                    'timestamp with time zone'

        )::text

    UNION ALL

    -- =================================================
    -- PENDING EXCEPTIONS INDEX
    -- =================================================

    SELECT

        '08_engine_integrity',

        'pending_exceptions_index',

        EXISTS (

            SELECT 1

            FROM pg_indexes

            WHERE schemaname = 'public'

                AND tablename =
                    'recurrence_exceptions'

                AND indexname =
                    'recurrence_exceptions_pending_idx'

        )::text

    UNION ALL

    -- =================================================
    -- UNIQUE CALENDAR EVENT ASSOCIATION
    -- =================================================

    SELECT

        '08_engine_integrity',

        'unique_calendar_event_association',

        EXISTS (

            SELECT 1

            FROM pg_index AS i

            JOIN pg_class AS c

                ON c.oid = i.indexrelid

            JOIN pg_namespace AS n

                ON n.oid = c.relnamespace

            WHERE n.nspname = 'public'

                AND c.relname =
                    'recurrence_occurrences_calendar_event_unique'

                AND i.indisunique = true

                AND i.indisvalid = true

        )::text

    UNION ALL

    -- =================================================
    -- DEFAULT CALENDAR INTEGRITY
    -- =================================================

    SELECT

        '09_data_integrity',

        'workspaces_without_default_calendar',

        count(*)::text

    FROM public.workspaces AS w

    WHERE NOT EXISTS (

        SELECT 1

        FROM public.calendars AS c

        WHERE c.workspace_id = w.id

            AND c.is_default = true

            AND c.is_archived = false

    )

    UNION ALL

    SELECT

        '09_data_integrity',

        'workspaces_with_duplicate_defaults',

        count(*)::text

    FROM (

        SELECT workspace_id

        FROM public.calendars

        WHERE is_default = true

            AND is_archived = false

        GROUP BY workspace_id

        HAVING count(*) > 1

    ) AS duplicates

    UNION ALL

    -- =================================================
    -- OCCURRENCE INTEGRITY
    -- =================================================

    SELECT

        '09_data_integrity',

        'duplicate_occurrence_keys',

        count(*)::text

    FROM (

        SELECT

            workspace_id,

            recurrence_rule_id,

            occurrence_key

        FROM public.recurrence_occurrences

        GROUP BY

            workspace_id,

            recurrence_rule_id,

            occurrence_key

        HAVING count(*) > 1

    ) AS duplicates

    UNION ALL

    SELECT

        '09_data_integrity',

        'duplicate_calendar_event_links',

        count(*)::text

    FROM (

        SELECT

            workspace_id,

            calendar_event_id

        FROM public.recurrence_occurrences

        WHERE calendar_event_id IS NOT NULL

        GROUP BY

            workspace_id,

            calendar_event_id

        HAVING count(*) > 1

    ) AS duplicates

)

SELECT

    section,

    verification,

    result

FROM verification

ORDER BY

    section,

    verification;
