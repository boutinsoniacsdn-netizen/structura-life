-- =============================================
-- STRUCTURA LIFE
-- Query 002 : User Foundations Verification
-- =============================================


-- 1. VERIFY TABLES

SELECT
    schemaname,
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN (
    'profiles',
    'user_preferences',
    'workspaces',
    'workspace_members'
)
ORDER BY tablename;


-- 2. VERIFY SECURITY POLICIES

SELECT
    tablename,
    policyname,
    roles,
    cmd
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN (
    'profiles',
    'user_preferences',
    'workspaces',
    'workspace_members'
)
ORDER BY tablename, policyname;


-- 3. VERIFY TRIGGERS

SELECT
    event_object_schema,
    event_object_table,
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers
WHERE trigger_name IN (
    'on_auth_user_created',
    'profiles_updated_at',
    'user_preferences_updated_at',
    'workspaces_updated_at'
)
ORDER BY trigger_name;


-- 4. VERIFY AUTOMATIC FUNCTIONS

SELECT
    routine_schema,
    routine_name,
    routine_type,
    security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN (
    'initialize_new_user',
    'set_updated_at'
)
ORDER BY routine_name;


-- 5. VERIFY API PERMISSIONS

SELECT
    table_name,
    grantee,
    privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public'
AND table_name IN (
    'profiles',
    'user_preferences',
    'workspaces',
    'workspace_members'
)
AND grantee IN (
    'anon',
    'authenticated',
    'PUBLIC'
)
ORDER BY table_name, grantee, privilege_type;


-- 6. FINAL VERIFICATION SUMMARY

SELECT
    (
        SELECT COUNT(*)
        FROM pg_tables
        WHERE schemaname = 'public'
        AND tablename IN (
            'profiles',
            'user_preferences',
            'workspaces',
            'workspace_members'
        )
    ) AS tables_created,

    (
        SELECT COUNT(*)
        FROM pg_tables
        WHERE schemaname = 'public'
        AND rowsecurity = TRUE
        AND tablename IN (
            'profiles',
            'user_preferences',
            'workspaces',
            'workspace_members'
        )
    ) AS tables_with_rls,

    (
        SELECT COUNT(*)
        FROM pg_policies
        WHERE schemaname = 'public'
        AND tablename IN (
            'profiles',
            'user_preferences',
            'workspaces',
            'workspace_members'
        )
    ) AS security_policies,

    (
        SELECT COUNT(*)
        FROM information_schema.triggers
        WHERE trigger_name IN (
            'on_auth_user_created',
            'profiles_updated_at',
            'user_preferences_updated_at',
            'workspaces_updated_at'
        )
    ) AS triggers_created,

    (
        SELECT COUNT(*)
        FROM information_schema.routines
        WHERE routine_schema = 'public'
        AND routine_name IN (
            'initialize_new_user',
            'set_updated_at'
        )
    ) AS functions_created,

    (
        SELECT COUNT(*)
        FROM information_schema.table_privileges
        WHERE table_schema = 'public'
        AND table_name IN (
            'profiles',
            'user_preferences',
            'workspaces',
            'workspace_members'
        )
        AND grantee IN ('anon', 'PUBLIC')
    ) AS anonymous_permissions;
