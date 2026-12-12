-- =====================================================
-- STRUCTURA LIFE
-- 052.11.2 - Calendar User Isolation Verification
-- =====================================================

BEGIN;

-- =====================================================
-- PREPARE TEST USERS
-- =====================================================

CREATE TEMP TABLE calendar_isolation_users
ON COMMIT DROP
AS

SELECT
    owner_id AS user_id,
    row_number() OVER (
        ORDER BY owner_id
    ) AS user_number

FROM (
    SELECT DISTINCT owner_id
    FROM public.workspaces
) AS owners

LIMIT 2;


DO $$
BEGIN

    IF (
        SELECT count(*)
        FROM calendar_isolation_users
    ) < 2 THEN

        RAISE EXCEPTION
            'Two distinct workspace owners are required';

    END IF;

END;
$$;


-- =====================================================
-- PREPARE EXPECTED WORKSPACES
-- =====================================================

CREATE TEMP TABLE calendar_isolation_workspaces
ON COMMIT DROP
AS

SELECT
    w.id AS workspace_id,
    u.user_number

FROM public.workspaces AS w

JOIN calendar_isolation_users AS u
    ON u.user_id = w.owner_id;


-- =====================================================
-- PREPARE TEST RESULTS
-- =====================================================

CREATE TEMP TABLE calendar_isolation_results (

    tested_user text NOT NULL,
    table_name text NOT NULL,
    expected_own_rows bigint NOT NULL,
    visible_own_rows bigint NOT NULL,
    visible_other_rows bigint NOT NULL

) ON COMMIT DROP;


-- =====================================================
-- PREPARE EXPECTED ROW COUNTS
-- =====================================================

CREATE TEMP TABLE calendar_isolation_expected
ON COMMIT DROP
AS

SELECT
    w.user_number,
    'calendars'::text AS table_name,
    count(t.id) AS expected_rows

FROM calendar_isolation_workspaces AS w

LEFT JOIN public.calendars AS t
    ON t.workspace_id = w.workspace_id

GROUP BY w.user_number;


DO $$
DECLARE

    v_table text;

BEGIN

    FOREACH v_table IN ARRAY ARRAY[

        'calendar_categories',
        'calendar_events',
        'tasks',
        'recurrence_rules',
        'recurrence_time_slots',
        'recurrence_windows',
        'recurrence_occurrences',
        'recurrence_exceptions',
        'task_completion_history'

    ]

    LOOP

        EXECUTE format(

            'INSERT INTO calendar_isolation_expected
             SELECT
                 w.user_number,
                 %L,
                 count(t.id)
             FROM calendar_isolation_workspaces AS w
             LEFT JOIN public.%I AS t
                 ON t.workspace_id = w.workspace_id
             GROUP BY w.user_number',

            v_table,
            v_table

        );

    END LOOP;

END;
$$;


-- =====================================================
-- TEMPORARY TEST PERMISSIONS
-- =====================================================

GRANT SELECT
ON calendar_isolation_users
TO authenticated;

GRANT SELECT
ON calendar_isolation_workspaces
TO authenticated;

GRANT SELECT
ON calendar_isolation_expected
TO authenticated;

GRANT SELECT, INSERT
ON calendar_isolation_results
TO authenticated;


-- =====================================================
-- SIMULATE AUTHENTICATED USERS
-- =====================================================

SET LOCAL ROLE authenticated;


DO $$
DECLARE

    v_user record;
    v_table text;
    v_expected bigint;
    v_own bigint;
    v_other bigint;

BEGIN

    FOR v_user IN

        SELECT *
        FROM calendar_isolation_users
        ORDER BY user_number

    LOOP

        PERFORM set_config(

            'request.jwt.claim.sub',
            v_user.user_id::text,
            true

        );

        PERFORM set_config(

            'request.jwt.claims',

            jsonb_build_object(

                'sub', v_user.user_id,
                'role', 'authenticated'

            )::text,

            true

        );


        FOREACH v_table IN ARRAY ARRAY[

            'calendars',
            'calendar_categories',
            'calendar_events',
            'tasks',
            'recurrence_rules',
            'recurrence_time_slots',
            'recurrence_windows',
            'recurrence_occurrences',
            'recurrence_exceptions',
            'task_completion_history'

        ]

        LOOP

            SELECT expected_rows
            INTO v_expected

            FROM calendar_isolation_expected

            WHERE user_number = v_user.user_number
                AND table_name = v_table;


            EXECUTE format(

                'SELECT count(*)
                 FROM public.%I AS t
                 WHERE EXISTS (

                     SELECT 1
                     FROM calendar_isolation_workspaces AS w

                     WHERE w.workspace_id = t.workspace_id
                         AND w.user_number = $1

                 )',

                v_table

            )

            INTO v_own

            USING v_user.user_number;


            EXECUTE format(

                'SELECT count(*)
                 FROM public.%I AS t
                 WHERE NOT EXISTS (

                     SELECT 1
                     FROM calendar_isolation_workspaces AS w

                     WHERE w.workspace_id = t.workspace_id
                         AND w.user_number = $1

                 )',

                v_table

            )

            INTO v_other

            USING v_user.user_number;


            INSERT INTO calendar_isolation_results (

                tested_user,
                table_name,
                expected_own_rows,
                visible_own_rows,
                visible_other_rows

            )

            VALUES (

                'User ' || v_user.user_number,
                v_table,
                COALESCE(v_expected, 0),
                v_own,
                v_other

            );

        END LOOP;

    END LOOP;

END;
$$;


-- =====================================================
-- RESTORE ORIGINAL ROLE
-- =====================================================

RESET ROLE;


-- =====================================================
-- FINAL VERIFICATION RESULTS
-- =====================================================

SELECT

    tested_user,
    table_name,
    expected_own_rows,
    visible_own_rows,
    visible_other_rows,

    CASE

        WHEN visible_other_rows > 0

            THEN 'FAIL - OTHER DATA VISIBLE'

        WHEN visible_own_rows <> expected_own_rows

            THEN 'FAIL - OWN DATA MISMATCH'

        WHEN expected_own_rows = 0

            THEN 'INCONCLUSIVE - NO OWN TEST DATA'

        ELSE

            'PASS'

    END AS result

FROM calendar_isolation_results

ORDER BY

    tested_user,
    table_name;


-- =====================================================
-- REMOVE ALL TEMPORARY TEST CHANGES
-- =====================================================

ROLLBACK;
