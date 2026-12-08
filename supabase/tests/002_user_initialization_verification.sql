-- =============================================
-- STRUCTURA LIFE
-- Query 003 : User Initialization Verification
-- =============================================

SELECT
    u.id AS user_id,

    u.email_confirmed_at IS NOT NULL
        AS email_confirmed,

    p.id IS NOT NULL
        AS profile_created,

    up.user_id IS NOT NULL
        AS preferences_created,

    w.id IS NOT NULL
        AS personal_workspace_created,

    wm.user_id IS NOT NULL
        AS membership_created,

    wm.role AS workspace_role,

    up.language,

    up.timezone,

    up.theme,

    up.currency,

    w.name AS workspace_name

FROM auth.users u

LEFT JOIN public.profiles p
    ON p.id = u.id

LEFT JOIN public.user_preferences up
    ON up.user_id = u.id

LEFT JOIN public.workspaces w
    ON w.owner_id = u.id
    AND w.workspace_type = 'personal'

LEFT JOIN public.workspace_members wm
    ON wm.workspace_id = w.id
    AND wm.user_id = u.id

ORDER BY u.created_at DESC;
