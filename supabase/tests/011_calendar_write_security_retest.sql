BEGIN;

CREATE TEMP TABLE calendar_test_users (
    user_number integer,
    user_id uuid,
    workspace_id uuid
) ON COMMIT DROP;

INSERT INTO calendar_test_users
SELECT
    row_number() OVER (ORDER BY owner_id)::integer,
    owner_id,
    id
FROM public.workspaces
WHERE workspace_type = 'personal'
ORDER BY owner_id
LIMIT 2;

DO $$
BEGIN
    IF (SELECT count(*) FROM calendar_test_users) <> 2 THEN
        RAISE EXCEPTION 'Two test users are required';
    END IF;
END;
$$;

CREATE TEMP TABLE calendar_test_results (
    tested_user text,
    table_name text,
    operation text,
    affected_rows integer,
    result text
) ON COMMIT DROP;

GRANT SELECT ON calendar_test_users TO authenticated;
GRANT INSERT ON calendar_test_results TO authenticated;

SET LOCAL ROLE authenticated;

DO $$
DECLARE
    test_user record;
    other_workspace uuid;
    own_calendar uuid;
    own_category uuid;
    other_calendar uuid;
    other_category uuid;
    affected integer;
    test_name text;
    user_label text;
BEGIN
    FOR test_user IN
        SELECT *
        FROM calendar_test_users
        ORDER BY user_number
    LOOP
        user_label := 'User ' || test_user.user_number;

        PERFORM set_config(
            'request.jwt.claim.sub',
            test_user.user_id::text,
            true
        );

        PERFORM set_config(
            'request.jwt.claims',
            jsonb_build_object(
                'sub', test_user.user_id,
                'role', 'authenticated'
            )::text,
            true
        );

        SELECT workspace_id
        INTO other_workspace
        FROM calendar_test_users
        WHERE user_number <> test_user.user_number;

        test_name := 'Security test ' || gen_random_uuid()::text;

        own_calendar := NULL;
        own_category := NULL;

        -- CREATE OWN CALENDAR

        BEGIN
            INSERT INTO public.calendars (
                workspace_id,
                name
            )
            VALUES (
                test_user.workspace_id,
                test_name
            )
            RETURNING id INTO own_calendar;

            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendars',
                'insert_own',
                1,
                'PASS'
            );

        EXCEPTION WHEN OTHERS THEN
            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendars',
                'insert_own',
                0,
                'FAIL - ' || SQLERRM
            );
        END;

        -- CREATE OWN CATEGORY

        BEGIN
            INSERT INTO public.calendar_categories (
                workspace_id,
                name
            )
            VALUES (
                test_user.workspace_id,
                test_name
            )
            RETURNING id INTO own_category;

            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendar_categories',
                'insert_own',
                1,
                'PASS'
            );

        EXCEPTION WHEN OTHERS THEN
            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendar_categories',
                'insert_own',
                0,
                'FAIL - ' || SQLERRM
            );
        END;

        -- UPDATE OWN CALENDAR

        UPDATE public.calendars
        SET description = 'Updated security test'
        WHERE id = own_calendar;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendars',
            'update_own',
            affected,
            CASE WHEN affected = 1
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        -- UPDATE OWN CATEGORY

        UPDATE public.calendar_categories
        SET description = 'Updated security test'
        WHERE id = own_category;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendar_categories',
            'update_own',
            affected,
            CASE WHEN affected = 1
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        -- BLOCK INSERT INTO OTHER WORKSPACE

        BEGIN
            INSERT INTO public.calendars (
                workspace_id,
                name
            )
            VALUES (
                other_workspace,
                test_name
            );

            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendars',
                'insert_other',
                1,
                'FAIL'
            );

        EXCEPTION WHEN insufficient_privilege THEN
            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendars',
                'insert_other',
                0,
                'PASS'
            );
        END;

        BEGIN
            INSERT INTO public.calendar_categories (
                workspace_id,
                name
            )
            VALUES (
                other_workspace,
                test_name
            );

            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendar_categories',
                'insert_other',
                1,
                'FAIL'
            );

        EXCEPTION WHEN insufficient_privilege THEN
            INSERT INTO calendar_test_results
            VALUES (
                user_label,
                'calendar_categories',
                'insert_other',
                0,
                'PASS'
            );
        END;

        -- BLOCK UPDATES IN OTHER WORKSPACE

        UPDATE public.calendars
        SET description = 'Unauthorized test'
        WHERE workspace_id = other_workspace;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendars',
            'update_other',
            affected,
            CASE WHEN affected = 0
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        UPDATE public.calendar_categories
        SET description = 'Unauthorized test'
        WHERE workspace_id = other_workspace;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendar_categories',
            'update_other',
            affected,
            CASE WHEN affected = 0
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        -- BLOCK DELETIONS IN OTHER WORKSPACE

        DELETE FROM public.calendars
        WHERE workspace_id = other_workspace;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendars',
            'delete_other',
            affected,
            CASE WHEN affected = 0
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        DELETE FROM public.calendar_categories
        WHERE workspace_id = other_workspace;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendar_categories',
            'delete_other',
            affected,
            CASE WHEN affected = 0
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        -- PROTECT DEFAULT CALENDAR

        DELETE FROM public.calendars
        WHERE workspace_id = test_user.workspace_id
          AND is_default = true;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendars',
            'delete_default',
            affected,
            CASE WHEN affected = 0
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        -- DELETE OWN TEMPORARY CALENDAR

        DELETE FROM public.calendars
        WHERE id = own_calendar;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendars',
            'delete_own',
            affected,
            CASE WHEN affected = 1
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

        -- DELETE OWN TEMPORARY CATEGORY

        DELETE FROM public.calendar_categories
        WHERE id = own_category;

        GET DIAGNOSTICS affected = ROW_COUNT;

        INSERT INTO calendar_test_results
        VALUES (
            user_label,
            'calendar_categories',
            'delete_own',
            affected,
            CASE WHEN affected = 1
                THEN 'PASS'
                ELSE 'FAIL'
            END
        );

    END LOOP;
END;
$$;

RESET ROLE;

SELECT *
FROM calendar_test_results
ORDER BY
    tested_user,
    table_name,
    operation;

ROLLBACK;
