-- ============================================================
-- Videos cortos en la demostración de ejercicios propios.
-- exercise-media acepta MP4/MOV y sube el tope a 15 MB (lo que pesa un video de 15 s).
-- Las imágenes siguen limitadas a 2 MB, pero ese control lo hace la app: el bucket solo
-- admite un tope por archivo, sin distinguir tipo.
-- ============================================================

update storage.buckets
set file_size_limit = 15728640,
    allowed_mime_types = array['image/webp', 'image/gif', 'image/jpeg', 'image/png', 'video/mp4', 'video/quicktime']
where id = 'exercise-media';
