-- =====================================================
-- STRUCTURA LIFE
-- 052.11.3 - Calendar Write Security Verification
-- =====================================================

BEGIN;

-- =====================================================
-- PREPARE TEST USERS
-- =====================================================

CREATE TEMP TABLE calendar_write_users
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
        FROM calendar_write_users
    ) < 2 THEN

        RAISE EXCEPTION
            'Two distinct workspace owners are required';

    END IF;

END;
$$;


-- =====================================================
-- PREPARE TEST WORKSPACES
-- =====================================================

CREATE TEMP TABLE calendar_write_workspaces
ON COMMIT DROP
AS

SELECT
    w.id AS workspace_id,
    u.user_number

FROM public.workspaces AS w

JOIN calendar_write_users AS u
    ON u.user_id = w.owner_id;


-- =====================================================
-- PREPARE TEST TARGETS
-- =====================================================

CREATE TEMP TABLE calendar_write_targets
ON COMMIT DROP
AS

SELECT
    w.user_number,
    w.workspace_id,
    'calendars'::text AS table_name,
    c.id AS target_id

FROM calendar_write_workspaces AS w

JOIN public.calendars AS c
    ON c.workspace_id = w.workspace_id

UNION ALL

SELECT
    w.user_number,
    w.workspace_id,
    'calendar_categories'::text,
    c.id

FROM calendar_write_workspaces AS w

JOIN public.calendar_categories AS c
    ON c.workspace_id = w.workspace_id;


-- =====================================================
-- PREPARE RESULTS
-- =====================================================

CREATE TEMP TABLE calendar_write_results (

    tested_user text NOT NULL,
    table_name text NOT NULL,
    operation text NOT NULL,
    affected_rows integer NOT NULL,
    result text NOT NULL

) ON COMMIT DROP;


-- =====================================================
-- TEMPORARY PERMISSIONS
-- =====================================================

GRANT SELECT
ON calendar_write_users
TO authenticated;

GRANT SELECT
ON calendar_write_workspaces
TO authenticated;

GRANT SELECT
ON calendar_write_targets
TO authenticated;

GRANT SELECT, INSERT
ON calendar_write_results
TO authenticated;


-- =====================================================
-- SIMULATE AUTHENTICATED USERS
-- =====================================================

SET LOCAL ROLE authenticated;


DO $$
DECLARE

    v_user record;
    v_table text;

    v_own_id uuid;
    v_other_id uuid;

    v_own_workspace uuid;
    v_other_workspace uuid;

    v_inserted_id uuid;
    v_count integer;

BEGIN

    FOR v_user IN

        SELECT *
        FROM calendar_write_users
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


        SELECT workspace_id
        INTO v_own_workspace

        FROM calendar_write_workspaces

        WHERE user_number = v_user.user_number

        ORDER BY workspace_id
        LIMIT 1;


        SELECT workspace_id
        INTO v_other_workspace

        FROM calendar_write_workspaces

        WHERE user_number <> v_user.user_number

        ORDER BY workspace_id
        LIMIT 1;


        FOREACH v_table IN ARRAY ARRAY[

            'calendars',
            'calendar_categories'

        ]

        LOOP

            -- =========================================
            -- SELECT TEST TARGETS
            -- =========================================

            SELECT target_id
            INTO v_own_id

            FROM calendar_write_targets

            WHERE user_number = v_user.user_number
                AND table_name = v_table

            ORDER BY target_id
            LIMIT 1;


            SELECT target_id
            INTO v_other_id

            FROM calendar_write_targets

            WHERE user_number <> v_user.user_number
                AND table_name = v_table

            ORDER BY target_id
            LIMIT 1;


            -- =========================================
            -- TEST 1: UPDATE OWN DATA
            -- =========================================

            BEGIN

                EXECUTE format(

                    'UPDATE public.%I
                     SET description = $1
                     WHERE id = $2',

                    v_table

                )

                USING
                    'Temporary Structura Life security test',
                    v_own_id;

                GET DIAGNOSTICS v_count = ROW_COUNT;


                INSERT INTO calendar_write_results

                VALUES (

                    'User ' || v_user.user_number,
                    v_table,
                    'update_own',
                    v_count,

                    CASE

                        WHEN v_own_id IS NULL
                            THEN 'INCONCLUSIVE'

                        WHEN v_count = 1
                            THEN 'PASS'

                        ELSE 'FAIL'

                    END

                );

            EXCEPTION
                WHEN insufficient_privilege THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'update_own',
                        0,
                        'FAIL - PERMISSION DENIED'
                    );

            END;


            -- =========================================
            -- TEST 2: UPDATE OTHER USER DATA
            -- =========================================

            BEGIN

                EXECUTE format(

                    'UPDATE public.%I
                     SET description = $1
                     WHERE id = $2',

                    v_table

                )

                USING
                    'Unauthorized security test',
                    v_other_id;

                GET DIAGNOSTICS v_count = ROW_COUNT;


                INSERT INTO calendar_write_results

                VALUES (

                    'User ' || v_user.user_number,
                    v_table,
                    'update_other',
                    v_count,

                    CASE

                        WHEN v_other_id IS NULL
                            THEN 'INCONCLUSIVE'

                        WHEN v_count = 0
                            THEN 'PASS'

                        ELSE 'FAIL'

                    END

                );

            EXCEPTION
                WHEN insufficient_privilege THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'update_other',
                        0,
                        'PASS'
                    );

            END;


            -- =========================================
            -- TEST 3: INSERT OWN DATA
            -- =========================================

            v_inserted_id := gen_random_uuid();

            BEGIN

                EXECUTE format(

                    'INSERT INTO public.%I (
                        id,
                        workspace_id,
                        name
                     )
                     VALUES ($1, $2, $3)',

                    v_table

                )

                USING
                    v_inserted_id,
                    v_own_workspace,
                    'Security test ' || v_inserted_id::text;

                GET DIAGNOSTICS v_count = ROW_COUNT;


                INSERT INTO calendar_write_results

                VALUES (

                    'User ' || v_user.user_number,
                    v_table,
                    'insert_own',
                    v_count,

                    CASE
                        WHEN v_count = 1 THEN 'PASS'
                        ELSE 'FAIL'
                    END

                );

            EXCEPTION
                WHEN insufficient_privilege THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'insert_own',
                        0,
                        'FAIL - PERMISSION DENIED'
                    );

            END;


            -- =========================================
            -- TEST 4: INSERT INTO OTHER WORKSPACE
            -- =========================================

            BEGIN

                EXECUTE format(

                    'INSERT INTO public.%I (
                        workspace_id,
                        name
                     )
                     VALUES ($1, $2)',

                    v_table

                )

                USING
                    v_other_workspace,
                    'Unauthorized ' || gen_random_uuid()::text;

                GET DIAGNOSTICS v_count = ROW_COUNT;


                INSERT INTO calendar_write_results

                VALUES (

                    'User ' || v_user.user_number,
                    v_table,
                    'insert_other',
                    v_count,
                    'FAIL'

                );

            EXCEPTION
                WHEN insufficient_privilege THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'insert_other',
                        0,
                        'PASS'
                    );

            END;


            -- =========================================
            -- TEST 5: DELETE OWN TEMPORARY DATA
            -- =========================================

            BEGIN

                EXECUTE format(

                    'DELETE FROM public.%I
                     WHERE id = $1',

                    v_table

                )

                USING v_inserted_id;

                GET DIAGNOSTICS v_count = ROW_COUNT;


                INSERT INTO calendar_write_results

                VALUES (

                    'User ' || v_user.user_number,
                    v_table,
                    'delete_own',
                    v_count,

                    CASE
                        WHEN v_count = 1 THEN 'PASS'
                        ELSE 'FAIL'
                    END

                );

            EXCEPTION
                WHEN insufficient_privilege THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'delete_own',
                        0,
                        'FAIL - PERMISSION DENIED'
                    );

            END;


            -- =========================================
            -- TEST 6: DELETE OTHER USER DATA
            -- =========================================

            BEGIN

                EXECUTE format(

                    'DELETE FROM public.%I
                     WHERE id = $1',

                    v_table

                )

                USING v_other_id;

                GET DIAGNOSTICS v_count = ROW_COUNT;


                INSERT INTO calendar_write_results

                VALUES (

                    'User ' || v_user.user_number,
                    v_table,
                    'delete_other',
                    v_count,

                    CASE

                        WHEN v_other_id IS NULL
                            THEN 'INCONCLUSIVE'

                        WHEN v_count = 0
                            THEN 'PASS'

                        ELSE 'FAIL'

                    END

                );

            EXCEPTION

                WHEN insufficient_privilege THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'delete_other',
                        0,
                        'PASS'
                    );

                WHEN foreign_key_violation
                    OR check_violation
                    OR raise_exception THEN

                    INSERT INTO calendar_write_results

                    VALUES (
                        'User ' || v_user.user_number,
                        v_table,
                        'delete_other',
                        0,
                        'INCONCLUSIVE - OTHER PROTECTION'
                    );

            END;

        END LOOP;

    END LOOP;

END;
$$;


-- =====================================================
-- RESTORE ORIGINAL ROLE
-- =====================================================

RESET ROLE;


-- =====================================================
-- FINAL RESULTS
-- =====================================================

SELECT

    tested_user,
    table_name,
    operation,
    affected_rows,
    result

FROM calendar_write_results

ORDER BY

    tested_user,
    table_name,
    operation;


-- =====================================================
-- CANCEL ALL TEST MODIFICATIONS
-- =====================================================

ROLLBACK;
