BEGIN;

-- =====================================================
-- STRUCTURA LIFE
-- 052.6 - Default Calendar Categories
-- =====================================================

-- =====================================================
-- DEFAULT CATEGORY INITIALIZATION FUNCTION
-- =====================================================

CREATE FUNCTION public.seed_workspace_calendar_categories(
    p_workspace_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_owner_id uuid;
    v_language text;
BEGIN

    SELECT
        w.owner_id,
        COALESCE(p.language, 'fr')
    INTO
        v_owner_id,
        v_language
    FROM public.workspaces AS w
    LEFT JOIN public.user_preferences AS p
        ON p.user_id = w.owner_id
    WHERE w.id = p_workspace_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'WORKSPACE_NOT_FOUND';
    END IF;

    INSERT INTO public.calendar_categories (
        workspace_id,
        created_by,
        name,
        description,
        color,
        icon,
        is_favorite,
        is_archived,
        sort_order
    )
    SELECT
        p_workspace_id,
        v_owner_id,

        CASE
            WHEN v_language = 'en'
                THEN categories.name_en
            ELSE categories.name_fr
        END,

        '',
        categories.color,
        categories.icon,
        false,
        false,
        categories.sort_order

    FROM (
        VALUES

        (
            'Personnel',
            'Personal',
            '#A7C7E7',
            '👤',
            10
        ),

        (
            'Famille',
            'Family',
            '#F8C8DC',
            '👪',
            20
        ),

        (
            'Travail',
            'Work',
            '#1E40AF',
            '💼',
            30
        ),

        (
            'Animaux',
            'Animals',
            '#B5EAD7',
            '🐾',
            40
        ),

        (
            'Alimentation',
            'Food',
            '#FFD6A5',
            '🍽️',
            50
        ),

        (
            'Ménage',
            'Housekeeping',
            '#CDB4DB',
            '🧹',
            60
        ),

        (
            'Santé',
            'Health',
            '#FFB5C2',
            '❤️',
            70
        ),

        (
            'Bien-être',
            'Wellbeing',
            '#86EFAC',
            '🌿',
            80
        ),

        (
            'Finances',
            'Finances',
            '#047857',
            '💰',
            90
        ),

        (
            'Rendez-vous',
            'Appointments',
            '#EF4444',
            '📅',
            100
        ),

        (
            'Repos',
            'Rest',
            '#E8E2D6',
            '😴',
            110
        ),

        (
            'Projets',
            'Projects',
            '#FDE047',
            '🎯',
            120
        ),

        (
            'Courses',
            'Shopping',
            '#FDBA74',
            '🛒',
            130
        ),

        (
            'Loisirs',
            'Leisure',
            '#C4B5FD',
            '🎨',
            140
        ),

        (
            'Activité physique',
            'Physical activity',
            '#38BDF8',
            '🏃',
            150
        ),

        (
            'Transport',
            'Transportation',
            '#94A3B8',
            '🚗',
            160
        ),

        (
            'Études',
            'Education',
            '#818CF8',
            '📚',
            170
        ),

        (
            'Entretien',
            'Maintenance',
            '#D6D3D1',
            '🔧',
            180
        ),

        (
            'Événements',
            'Events',
            '#F472B6',
            '🎉',
            190
        ),

        (
            'Autres',
            'Other',
            '#9CA3AF',
            '📌',
            200
        )

    ) AS categories (
        name_fr,
        name_en,
        color,
        icon,
        sort_order
    )

    ON CONFLICT DO NOTHING;

END;
$$;

-- =====================================================
-- WORKSPACE INITIALIZATION TRIGGER FUNCTION
-- =====================================================

CREATE FUNCTION public.initialize_workspace_calendar_categories()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    PERFORM public.seed_workspace_calendar_categories(
        NEW.id
    );

    RETURN NEW;

END;
$$;

-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL
ON FUNCTION public.seed_workspace_calendar_categories(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL
ON FUNCTION public.initialize_workspace_calendar_categories()
FROM PUBLIC, anon, authenticated;

-- =====================================================
-- AUTOMATIC WORKSPACE TRIGGER
-- =====================================================

CREATE TRIGGER workspaces_initialize_calendar_categories
AFTER INSERT ON public.workspaces
FOR EACH ROW
EXECUTE FUNCTION
    public.initialize_workspace_calendar_categories();

-- =====================================================
-- INITIALIZE EXISTING WORKSPACES
-- =====================================================

DO $$
DECLARE
    v_workspace record;
BEGIN

    FOR v_workspace IN
        SELECT id
        FROM public.workspaces
    LOOP

        PERFORM public.seed_workspace_calendar_categories(
            v_workspace.id
        );

    END LOOP;

END;
$$;

COMMIT;
