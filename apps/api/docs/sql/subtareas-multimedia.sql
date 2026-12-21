-- Subtareas con foto, vídeo o audio (enlace).
-- Ejecutar en Supabase → SQL Editor. Es idempotente: se puede lanzar más de una vez.
--
-- Contrato (ver packages/shared/src/tasks.ts):
--   media_url  text  enlace https, hasta 2048 caracteres
--   media_type text  'image' | 'video' | 'audio'
--   Los dos van juntos: o ambos null o ambos con valor.
--
-- ORDEN DE DESPLIEGUE: ejecutar al menos el paso 1 (columnas) ANTES de desplegar la API.
-- La API pide subtasks(..., media_url, media_type, ...) al leer una tarea (findOne,
-- create, start, complete): sin las columnas, PostgREST devuelve error y esas rutas fallan.
-- Enviar media_url/media_type dentro de p_subtasks es inofensivo aunque insert_subtasks
-- aún no los lea (se ignoran): solo no se guardarían.

begin;

-- 1. Columnas y reglas -------------------------------------------------------

alter table public.subtasks
  add column if not exists media_url text,
  add column if not exists media_type text;

alter table public.subtasks drop constraint if exists subtasks_media_type_valido;
alter table public.subtasks add constraint subtasks_media_type_valido
  check (media_type is null or media_type in ('image', 'video', 'audio'));

alter table public.subtasks drop constraint if exists subtasks_media_completo;
alter table public.subtasks add constraint subtasks_media_completo
  check ((media_url is null) = (media_type is null));

alter table public.subtasks drop constraint if exists subtasks_media_url_https;
alter table public.subtasks add constraint subtasks_media_url_https
  check (media_url is null or (media_url ~* '^https://' and char_length(media_url) <= 2048));

-- 2. set_subtasks: devuelve también el enlace -------------------------------
-- (misma función que la actual; solo cambia el jsonb_build_object del final)

create or replace function public.set_subtasks(p_task_id uuid, p_titles jsonb)
returns jsonb
language plpgsql
set search_path to ''
as $function$
declare
  v public.tasks;
begin
  select * into v from public.tasks where id = p_task_id;
  if not found then
    raise exception 'La tarea no existe o no tienes acceso a ella';
  end if;
  if not private.can_edit_task_structure(p_task_id) then
    raise exception 'No tienes permiso para estructurar esta tarea';
  end if;
  if v.status <> 'pending' then
    raise exception 'Solo se pueden reestructurar las subtareas de una tarea que aún no ha empezado';
  end if;
  if jsonb_typeof(p_titles) is distinct from 'array' then
    raise exception 'Las subtareas deben ser una lista';
  end if;

  delete from public.subtasks where task_id = p_task_id;
  perform private.insert_subtasks(p_task_id, p_titles);

  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'position', s.position,
      'title', s.title,
      'description', s.description,
      'pictogram_id', s.pictogram_id,
      'media_url', s.media_url,
      'media_type', s.media_type,
      'status', s.status
    ) order by s.position), '[]'::jsonb)
    from public.subtasks s
    where s.task_id = p_task_id
  );
end
$function$;

-- 3. private.insert_subtasks: guarda el enlace de cada paso ------------------
-- La usan set_subtasks, create_task y create_task_for_students. Igual que la actual,
-- más media_url y media_type. Un enlace vacío o sin tipo se guarda como "sin contenido"
-- (los dos null) para no chocar con subtasks_media_completo.

create or replace function private.insert_subtasks(p_task_id uuid, p_subtasks jsonb)
returns void
language sql
set search_path to ''
as $function$
  insert into public.subtasks (task_id, position, title, description, pictogram_id, media_url, media_type)
  select p_task_id, (row_number() over (order by x.ord) - 1)::int, trim(x.title),
         nullif(trim(x.item->>'description'), ''), (x.item->>'pictogram_id')::uuid,
         case when x.media_url is not null and x.media_type is not null then x.media_url end,
         case when x.media_url is not null and x.media_type is not null then x.media_type end
  from (
    select e.item, e.ord,
           case when jsonb_typeof(e.item) = 'object' then e.item->>'title'
                else e.item #>> '{}' end as title,
           nullif(trim(e.item->>'media_url'), '') as media_url,
           nullif(trim(e.item->>'media_type'), '') as media_type
    from jsonb_array_elements(p_subtasks) with ordinality as e(item, ord)
  ) x
  where length(trim(x.title)) > 0
$function$;

-- 4. get_agenda: devuelve el enlace de cada paso -----------------------------
-- Igual que la actual; solo se añaden 'media_url' y 'media_type' a cada paso.
-- Incluye 'created_by' (cambio nº 2 de CAMBIOS-BD.md): sin él, al relanzar este
-- script nadie vería «Editar» y el panel de eliminar del tutor saldría vacío.

create or replace function public.get_agenda(
  p_student_id uuid default null::uuid,
  p_from timestamp with time zone default null::timestamp with time zone,
  p_to timestamp with time zone default null::timestamp with time zone
)
returns jsonb
language sql
stable
set search_path to ''
as $function$
  select coalesce(jsonb_agg(x.item order by x.due_at nulls last, x.created_at), '[]'::jsonb)
  from (
    select t.due_at, t.created_at,
      jsonb_build_object(
        'id', t.id, 'student_id', t.student_id, 'created_by', t.created_by, 'title', t.title,
        'description', t.description, 'due_at', t.due_at, 'ends_at', t.ends_at, 'origin', t.origin,
        'status', t.status, 'started_at', t.started_at,
        'completed_at', t.completed_at, 'pictogram_id', t.pictogram_id,
        'subtasks', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', s.id, 'position', s.position, 'title', s.title,
            'description', s.description, 'pictogram_id', s.pictogram_id,
            'media_url', s.media_url, 'media_type', s.media_type,
            'status', s.status) order by s.position)
          from public.subtasks s where s.task_id = t.id), '[]'::jsonb)
      ) as item
    from public.tasks t
    where t.student_id = coalesce(p_student_id, (select auth.uid()))
      and (p_from is null or t.due_at >= p_from)
      and (p_to is null or t.due_at < p_to)
  ) x
$function$;

commit;
