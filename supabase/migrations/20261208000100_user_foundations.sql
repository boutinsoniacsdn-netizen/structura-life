BEGIN;

-- =============================================
-- STRUCTURA LIFE
-- Migration 001 : User foundations
-- =============================================


-- =============================================
-- 1. PROFILES
-- =============================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,

    first_name TEXT NOT NULL DEFAULT '',
    last_name TEXT NOT NULL DEFAULT '',
    username TEXT UNIQUE,
    avatar_url TEXT,
    bio TEXT NOT NULL DEFAULT '',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =============================================
-- 2. USER PREFERENCES
-- =============================================

CREATE TABLE public.user_preferences (
    user_id UUID PRIMARY KEY
        REFERENCES public.profiles(id) ON DELETE CASCADE,

    language TEXT NOT NULL DEFAULT 'fr'
        CHECK (language IN ('fr', 'en')),

    timezone TEXT NOT NULL DEFAULT 'America/Toronto',

    theme TEXT NOT NULL DEFAULT 'system'
        CHECK (theme IN ('light', 'dark', 'system')),

    week_starts_on INTEGER NOT NULL DEFAULT 1
        CHECK (week_starts_on BETWEEN 0 AND 6),

    time_format TEXT NOT NULL DEFAULT '24h'
        CHECK (time_format IN ('12h', '24h')),

    date_format TEXT NOT NULL DEFAULT 'YYYY-MM-DD',

    currency TEXT NOT NULL DEFAULT 'CAD',

    email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    app_notifications BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =============================================
-- 3. WORKSPACES
-- =============================================

CREATE TABLE public.workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    owner_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,

    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',

    workspace_type TEXT NOT NULL DEFAULT 'personal'
        CHECK (
            workspace_type IN (
                'personal',
                'family',
                'professional',
                'shared'
            )
        ),

    icon TEXT NOT NULL DEFAULT '🏠',
    color TEXT NOT NULL DEFAULT '#10B981',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX workspaces_owner_id_idx
ON public.workspaces(owner_id);

CREATE UNIQUE INDEX workspaces_one_personal_per_owner
ON public.workspaces(owner_id)
WHERE workspace_type = 'personal';


-- =============================================
-- 4. WORKSPACE MEMBERS
-- =============================================

CREATE TABLE public.workspace_members (
    workspace_id UUID NOT NULL
        REFERENCES public.workspaces(id) ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,

    role TEXT NOT NULL DEFAULT 'viewer'
        CHECK (
            role IN (
                'owner',
                'admin',
                'editor',
                'viewer'
            )
        ),

    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (workspace_id, user_id)
);

CREATE INDEX workspace_members_user_id_idx
ON public.workspace_members(user_id);


-- =============================================
-- 5. AUTOMATIC UPDATED_AT
-- =============================================

CREATE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER user_preferences_updated_at
BEFORE UPDATE ON public.user_preferences
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER workspaces_updated_at
BEFORE UPDATE ON public.workspaces
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- =============================================
-- 6. ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.user_preferences
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.workspaces
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.workspace_members
ENABLE ROW LEVEL SECURITY;


-- =============================================
-- 7. API PERMISSIONS
-- =============================================

REVOKE ALL ON TABLE
    public.profiles,
    public.user_preferences,
    public.workspaces,
    public.workspace_members
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles
TO authenticated;

GRANT UPDATE (
    first_name,
    last_name,
    username,
    avatar_url,
    bio
)
ON public.profiles TO authenticated;

GRANT SELECT ON public.user_preferences
TO authenticated;

GRANT UPDATE (
    language,
    timezone,
    theme,
    week_starts_on,
    time_format,
    date_format,
    currency,
    email_notifications,
    app_notifications
)
ON public.user_preferences TO authenticated;

GRANT SELECT ON public.workspaces
TO authenticated;

GRANT UPDATE (
    name,
    description,
    icon,
    color
)
ON public.workspaces TO authenticated;

GRANT SELECT ON public.workspace_members
TO authenticated;


-- =============================================
-- 8. SECURITY POLICIES
-- =============================================

CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
TO authenticated
USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));


CREATE POLICY preferences_select_own
ON public.user_preferences
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY preferences_update_own
ON public.user_preferences
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));


CREATE POLICY workspaces_select_own
ON public.workspaces
FOR SELECT
TO authenticated
USING (owner_id = (SELECT auth.uid()));

CREATE POLICY workspaces_update_own
ON public.workspaces
FOR UPDATE
TO authenticated
USING (owner_id = (SELECT auth.uid()))
WITH CHECK (owner_id = (SELECT auth.uid()));


CREATE POLICY workspace_members_select_own
ON public.workspace_members
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));


-- =============================================
-- 9. AUTOMATIC USER INITIALIZATION
-- =============================================

CREATE FUNCTION public.initialize_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    new_workspace_id UUID;
    preferred_language TEXT;
BEGIN

    preferred_language :=
        CASE
            WHEN NEW.raw_user_meta_data ->> 'language' = 'en'
            THEN 'en'
            ELSE 'fr'
        END;

    INSERT INTO public.profiles (
        id,
        first_name,
        last_name
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'first_name',
            ''
        ),
        COALESCE(
            NEW.raw_user_meta_data ->> 'last_name',
            ''
        )
    );

    INSERT INTO public.user_preferences (
        user_id,
        language
    )
    VALUES (
        NEW.id,
        preferred_language
    );

    INSERT INTO public.workspaces (
        owner_id,
        name,
        workspace_type
    )
    VALUES (
        NEW.id,
        CASE
            WHEN preferred_language = 'en'
            THEN 'My personal workspace'
            ELSE 'Mon espace personnel'
        END,
        'personal'
    )
    RETURNING id INTO new_workspace_id;

    INSERT INTO public.workspace_members (
        workspace_id,
        user_id,
        role
    )
    VALUES (
        new_workspace_id,
        NEW.id,
        'owner'
    );

    RETURN NEW;

END;
$$;

REVOKE ALL ON FUNCTION public.initialize_new_user()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.initialize_new_user();


-- =============================================
-- END OF MIGRATION 001
-- =============================================

COMMIT;
