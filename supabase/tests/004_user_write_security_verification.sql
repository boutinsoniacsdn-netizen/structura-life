-- =============================================
-- STRUCTURA LIFE
-- Query 005 : User Write Security Verification
-- =============================================

BEGIN;

-- 1. IDENTIFY TEST USERS

SELECT set_config(
    'structura.test_user_a',
    (
        SELECT id::text
        FROM auth.users
        WHERE email <> 'test-isolation@example.com'
        ORDER BY created_at ASC
        LIMIT 1
    ),
    true
);

SELECT set_config(
    'structura.test_user_b',
    (
        SELECT id::text
        FROM auth.users
        WHERE email = 'test-isolation@example.com'
        LIMIT 1
    ),
    true
);

-- 2. SIMULATE AUTHENTICATED USER A

SET LOCAL ROLE authenticated;

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('structura.test_user_a'),
    true
);

SELECT set_config(
    'request.jwt.claims',
    json_build_object(
        'sub', current_setting('structura.test_user_a'),
        'role', 'authenticated'
    )::text,
    true
);

-- 3. VERIFY WRITE SECURITY

DO $$
DECLARE
    affected_rows INTEGER;
    results JSONB := '{}'::jsonb;
BEGIN

    -- Update own profile

    UPDATE public.profiles
    SET bio = 'Structura Life security test'
    WHERE id = auth.uid();

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    results := results || jsonb_build_object(
        'own_profile_update', affected_rows
    );

    -- Attempt to update another profile

    UPDATE public.profiles
    SET bio = 'Unauthorized modification'
    WHERE id = current_setting(
        'structura.test_user_b'
    )::uuid;

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    results := results || jsonb_build_object(
        'other_profile_update', affected_rows
    );

    -- Update own preferences

    UPDATE public.user_preferences
    SET theme = 'dark'
    WHERE user_id = auth.uid();

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    results := results || jsonb_build_object(
        'own_preferences_update', affected_rows
    );

    -- Attempt to update another user's preferences

    UPDATE public.user_preferences
    SET theme = 'dark'
    WHERE user_id = current_setting(
        'structura.test_user_b'
    )::uuid;

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    results := results || jsonb_build_object(
        'other_preferences_update', affected_rows
    );

    -- Update own workspace

    UPDATE public.workspaces
    SET description = 'Security test'
    WHERE owner_id = auth.uid();

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    results := results || jsonb_build_object(
        'own_workspace_update', affected_rows
    );

    -- Attempt to update another workspace

    UPDATE public.workspaces
    SET description = 'Unauthorized modification'
    WHERE owner_id = current_setting(
        'structura.test_user_b'
    )::uuid;

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    results := results || jsonb_build_object(
        'other_workspace_update', affected_rows
    );

    -- Attempt unauthorized role modification

    BEGIN

        UPDATE public.workspace_members
        SET role = 'admin'
        WHERE user_id = auth.uid();

        results := results || jsonb_build_object(
            'role_modification_blocked', false
        );

    EXCEPTION
        WHEN insufficient_privilege THEN

            results := results || jsonb_build_object(
                'role_modification_blocked', true
            );

    END;

    -- Attempt unauthorized profile deletion

    BEGIN

        DELETE FROM public.profiles
        WHERE id = auth.uid();

        results := results || jsonb_build_object(
            'profile_deletion_blocked', false
        );

    EXCEPTION
        WHEN insufficient_privilege THEN

            results := results || jsonb_build_object(
                'profile_deletion_blocked', true
            );

    END;

    PERFORM set_config(
        'structura.write_results',
        results::text,
        true
    );

END;
$$;

-- 4. RESTORE ADMINISTRATIVE ROLE

RESET ROLE;

-- 5. DISPLAY FINAL RESULTS

SELECT *
FROM jsonb_to_record(
    current_setting('structura.write_results')::jsonb
) AS results(
    own_profile_update INTEGER,
    other_profile_update INTEGER,
    own_preferences_update INTEGER,
    other_preferences_update INTEGER,
    own_workspace_update INTEGER,
    other_workspace_update INTEGER,
    role_modification_blocked BOOLEAN,
    profile_deletion_blocked BOOLEAN
);

-- 6. CANCEL ALL TEST MODIFICATIONS

ROLLBACK;
