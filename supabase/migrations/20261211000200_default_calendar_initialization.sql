BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.3 - Default Calendar Initialization
-- =====================================================

-- =====================================================
-- AUTOMATIC CALENDAR CREATION FUNCTION
-- =====================================================

CREATE FUNCTION public.initialize_workspace_calendar()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_language text;
    v_timezone text;
BEGIN

    SELECT
        language,
        timezone
    INTO
        v_language,
        v_timezone
    FROM public.user_preferences
    WHERE user_id = NEW.owner_id;

    INSERT INTO public.calendars (
        workspace_id,
        created_by,
        name,
        description,
        calendar_type,
        color,
        icon,
        timezone,
        is_default,
        is_visible,
        is_archived,
        sort_order
    )
    VALUES (
        NEW.id,
        NEW.owner_id,

        CASE
            WHEN v_language = 'en'
                THEN 'General calendar'
            ELSE 'Calendrier général'
        END,

        CASE
            WHEN v_language = 'en'
                THEN 'Your main organization calendar.'
            ELSE 'Ton calendrier principal d’organisation.'
        END,

        'general',
        '#10B981',
        '📅',
        COALESCE(v_timezone, 'America/Toronto'),
        true,
        true,
        false,
        0
    )
    ON CONFLICT (workspace_id)
        WHERE is_default = true
    DO NOTHING;

    RETURN NEW;

END;
$$;

-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL
ON FUNCTION public.initialize_workspace_calendar()
FROM PUBLIC, anon, authenticated;

-- =====================================================
-- AUTOMATIC WORKSPACE TRIGGER
-- =====================================================

CREATE TRIGGER workspaces_initialize_calendar
AFTER INSERT ON public.workspaces
FOR EACH ROW
EXECUTE FUNCTION public.initialize_workspace_calendar();

-- =====================================================
-- INITIALIZE EXISTING WORKSPACES
-- =====================================================

INSERT INTO public.calendars (
    workspace_id,
    created_by,
    name,
    description,
    calendar_type,
    color,
    icon,
    timezone,
    is_default,
    is_visible,
    is_archived,
    sort_order
)
SELECT
    w.id,
    w.owner_id,

    CASE
        WHEN p.language = 'en'
            THEN 'General calendar'
        ELSE 'Calendrier général'
    END,

    CASE
        WHEN p.language = 'en'
            THEN 'Your main organization calendar.'
        ELSE 'Ton calendrier principal d’organisation.'
    END,

    'general',
    '#10B981',
    '📅',
    COALESCE(p.timezone, 'America/Toronto'),
    true,
    true,
    false,
    0

FROM public.workspaces AS w

LEFT JOIN public.user_preferences AS p
    ON p.user_id = w.owner_id

WHERE NOT EXISTS (
    SELECT 1
    FROM public.calendars AS c
    WHERE c.workspace_id = w.id
      AND c.is_default = true
)

ON CONFLICT (workspace_id)
    WHERE is_default = true
DO NOTHING;

COMMIT;
