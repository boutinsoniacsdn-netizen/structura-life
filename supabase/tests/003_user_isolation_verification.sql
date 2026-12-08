-- =============================================
-- STRUCTURA LIFE
-- Query 004 : User Isolation Verification
-- =============================================

BEGIN;

-- 1. IDENTIFY BOTH TEST USERS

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

-- 3. VERIFY USER A ISOLATION

SELECT set_config(
    'structura.result_a',
    json_build_object(

        'user', 'A',

        'own_profile',
        (
            SELECT COUNT(*)
            FROM public.profiles
            WHERE id = auth.uid()
        ),

        'other_profiles',
        (
            SELECT COUNT(*)
            FROM public.profiles
            WHERE id <> auth.uid()
        ),

        'own_preferences',
        (
            SELECT COUNT(*)
            FROM public.user_preferences
            WHERE user_id = auth.uid()
        ),

        'other_preferences',
        (
            SELECT COUNT(*)
            FROM public.user_preferences
            WHERE user_id <> auth.uid()
        ),

        'own_workspaces',
        (
            SELECT COUNT(*)
            FROM public.workspaces
            WHERE owner_id = auth.uid()
        ),

        'other_workspaces',
        (
            SELECT COUNT(*)
            FROM public.workspaces
            WHERE owner_id <> auth.uid()
        ),

        'own_memberships',
        (
            SELECT COUNT(*)
            FROM public.workspace_members
            WHERE user_id = auth.uid()
        ),

        'other_memberships',
        (
            SELECT COUNT(*)
            FROM public.workspace_members
            WHERE user_id <> auth.uid()
        )

    )::text,
    true
);

-- 4. SIMULATE AUTHENTICATED USER B

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('structura.test_user_b'),
    true
);

SELECT set_config(
    'request.jwt.claims',
    json_build_object(
        'sub', current_setting('structura.test_user_b'),
        'role', 'authenticated'
    )::text,
    true
);

-- 5. VERIFY USER B ISOLATION

SELECT set_config(
    'structura.result_b',
    json_build_object(

        'user', 'B',

        'own_profile',
        (
            SELECT COUNT(*)
            FROM public.profiles
            WHERE id = auth.uid()
        ),

        'other_profiles',
        (
            SELECT COUNT(*)
            FROM public.profiles
            WHERE id <> auth.uid()
        ),

        'own_preferences',
        (
            SELECT COUNT(*)
            FROM public.user_preferences
            WHERE user_id = auth.uid()
        ),

        'other_preferences',
        (
            SELECT COUNT(*)
            FROM public.user_preferences
            WHERE user_id <> auth.uid()
        ),

        'own_workspaces',
        (
            SELECT COUNT(*)
            FROM public.workspaces
            WHERE owner_id = auth.uid()
        ),

        'other_workspaces',
        (
            SELECT COUNT(*)
            FROM public.workspaces
            WHERE owner_id <> auth.uid()
        ),

        'own_memberships',
        (
            SELECT COUNT(*)
            FROM public.workspace_members
            WHERE user_id = auth.uid()
        ),

        'other_memberships',
        (
            SELECT COUNT(*)
            FROM public.workspace_members
            WHERE user_id <> auth.uid()
        )

    )::text,
    true
);

-- 6. RESTORE ADMINISTRATIVE ROLE

RESET ROLE;

-- 7. FINAL VERIFICATION RESULTS

SELECT *
FROM json_to_recordset(
    json_build_array(
        current_setting('structura.result_a')::json,
        current_setting('structura.result_b')::json
    )
) AS results(
    "user" TEXT,
    own_profile INTEGER,
    other_profiles INTEGER,
    own_preferences INTEGER,
    other_preferences INTEGER,
    own_workspaces INTEGER,
    other_workspaces INTEGER,
    own_memberships INTEGER,
    other_memberships INTEGER
);

-- 8. RESTORE ORIGINAL SESSION STATE

ROLLBACK;
