-- ============================================================
-- Onboarding "¿Cuál es tu objetivo?" (Figma: Registro → Objetivo)
-- El diseño permite elegir VARIOS objetivos e incluye "Movilidad".
-- Se reemplaza user_profiles.goal (uno solo) por goals (arreglo) y se
-- registra cuándo el usuario terminó el onboarding.
-- ============================================================

alter table public.user_profiles
    add column goals text[] not null default '{}'
        check (goals <@ array['HYPERTROPHY','STRENGTH','WEIGHT_LOSS','MOBILITY','ENDURANCE','GENERAL_FITNESS']::text[]),
    add column onboarding_completed_at timestamptz;

update public.user_profiles set goals = array[goal] where goal is not null;

alter table public.user_profiles drop column goal;
