-- ============================================================
-- Primer intento de fix para RNF-06 (insuficiente: la cascada ejecuta cada
-- paso como sentencia interna, así que NO ACTION se valida antes de que se
-- borren los bloques). La solución definitiva está en
-- 20260919001000_account_deletion_fixes.sql (FK diferida).
-- ============================================================

alter table public.playlist_items
    drop constraint playlist_items_exercise_id_fkey,
    add constraint playlist_items_exercise_id_fkey
        foreign key (exercise_id) references public.exercises(id) on delete no action;
