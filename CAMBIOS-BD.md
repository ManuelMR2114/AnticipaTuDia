# Registro de cambios en la base de datos (Supabase)

Proyecto Supabase: **AnticipaTuDia** (`ikmdzgcqmtgxntmbgahs`).

El esquema no vive en este repositorio, así que aquí se anota **cada cambio** aplicado
a la base de datos, con el SQL exacto para deshacerlo. Se actualiza con cada cambio nuevo.

- Las migraciones se aplicaron con `apply_migration` y quedan registradas en
  `supabase_migrations.schema_migrations` con el nombre indicado.
- Para deshacer, ejecuta el bloque **Deshacer** en el SQL editor de Supabase
  (o como una migración nueva). Deshacer no borra la fila del historial de
  migraciones: se añade una nueva.
- **Orden para deshacerlo todo:** del último cambio al primero (de abajo arriba).
- Las consultas de solo lectura (catálogo, esquema, recuentos) no se anotan:
  no cambian nada.

---

## 1. `is_staff_of_incluye_family` — 2026-12-21

**Qué cambia:** `private.is_staff_of(sid)` admite también el rol `family` y la relación
`family` en `student_links`. Un familiar vinculado puede crear tareas asignadas a su
hijo y modificar o borrar **solo las que creó él** (la RLS sigue exigiendo
`created_by = auth.uid()`).

**Por qué:** HU-11, HU-12 y HU-16 incluyen a "Padre"; decisión del equipo: cada adulto
solo modifica lo que añadió.

**Alcance verificado antes de aplicar:** la función solo la usan `create_task`,
`delete_task`, `private.can_edit_task_structure` y las políticas `tasks_insert`,
`tasks_update` y `tasks_delete`.

**Depende de este cambio en código:** `apps/api/src/tareas/tareas.controller.ts`
(`family` en los `@Roles` de crear, asignar, modificar, eliminar y estructurar).
Si se deshace, el backend dejará pasar al familiar y la BD lo rechazará.

**Aplicado:**

```sql
CREATE OR REPLACE FUNCTION private.is_staff_of(sid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.my_role() in ('tutor','teacher','specialist','family') and exists (
    select 1 from public.student_links l
    where l.student_id = sid and l.linked_user_id = (select auth.uid())
      and l.relation in ('tutor','teacher','specialist','family'))
$function$;
```

**Deshacer** (definición anterior, tal cual estaba):

```sql
CREATE OR REPLACE FUNCTION private.is_staff_of(sid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.my_role() in ('tutor','teacher','specialist') and exists (
    select 1 from public.student_links l
    where l.student_id = sid and l.linked_user_id = (select auth.uid())
      and l.relation in ('tutor','teacher','specialist'))
$function$;
```

---

## 2. `get_agenda_devuelve_created_by` — 2026-12-21

**Qué cambia:** `public.get_agenda` añade `'created_by'` a cada tarea del JSON que
devuelve. El resto de la función queda igual.

**Por qué:** el frontend necesita saber quién creó cada tarea para ofrecer "Editar"
solo en las propias.

**Depende de este cambio en código:** `packages/shared/src/tasks.ts` (`Task.createdBy`),
`apps/api/src/tareas/tareas.service.ts` (`TaskRow`, `TASK_COLUMNS`, `toTask`) y en la web
`estadoAgenda.ts`, `VistaAgenda.tsx`, `ModificarTareaPage.tsx` y `EliminarTareasTutor.tsx`.
Si se deshace, la agenda llega sin `createdBy`: nadie verá "Editar" en el detalle y
el panel de eliminar del tutor saldrá vacío.

**Aplicado:**

```sql
CREATE OR REPLACE FUNCTION public.get_agenda(p_student_id uuid DEFAULT NULL::uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
```

**Deshacer** (definición anterior, sin `created_by`):

```sql
CREATE OR REPLACE FUNCTION public.get_agenda(p_student_id uuid DEFAULT NULL::uuid, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(x.item order by x.due_at nulls last, x.created_at), '[]'::jsonb)
  from (
    select t.due_at, t.created_at,
      jsonb_build_object(
        'id', t.id, 'student_id', t.student_id, 'title', t.title,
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
```

---

## 3. `crear_task_templates` — 2026-12-21

**Qué cambia:** tabla **nueva** `public.task_templates` ("Tareas guardadas"): contenido
de una tarea sin alumno ni fechas. Incluye índice por `created_by`, RLS activa con la
política `task_templates_owner` (cada adulto —tutor, profesor, especialista, familiar—
solo ve y gestiona las suyas) y el trigger `task_templates_touch` (usa la función
existente `private.touch_updated_at()`, que solo hace `new.updated_at = now()`).

**No modifica** `tasks`, `subtasks` ni ninguna función, política o trigger existente.
Al asignar una tarea guardada, su contenido se copia a `tasks`/`subtasks` con las
llamadas de siempre (`POST /tasks`, `POST /tasks/assign`).

**Estado al aplicarla:** 0 filas.

**Aplicado:**

```sql
create table public.task_templates (
  id           uuid primary key default gen_random_uuid(),
  created_by   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title        text not null check (length(trim(title)) > 0 and char_length(title) <= 200),
  description  text check (char_length(description) <= 2000),
  pictogram_id uuid references public.pictograms(id) on delete set null,
  -- Pasos con el mismo formato que p_subtasks de create_task:
  -- [{ title, description, pictogram_id, media_url, media_type }]
  steps        jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.task_templates is
  'Tareas guardadas (plantillas) de cada adulto: solo contenido, sin alumno ni fechas. Al asignarlas se copian a tasks/subtasks.';

create index task_templates_created_by_idx on public.task_templates (created_by);

alter table public.task_templates enable row level security;

create policy task_templates_owner on public.task_templates
  for all to authenticated
  using (created_by = (select auth.uid())
         and private.my_role() in ('tutor','teacher','specialist','family'))
  with check (created_by = (select auth.uid())
              and private.my_role() in ('tutor','teacher','specialist','family'));

create trigger task_templates_touch before update on public.task_templates
  for each row execute function private.touch_updated_at();
```

**Deshacer** (borra la tabla y, con ella, su índice, política y trigger):

```sql
-- ATENCIÓN: borra también las tareas guardadas que se hayan creado desde entonces.
-- Las tareas ya asignadas (en tasks/subtasks) NO se ven afectadas.
drop table if exists public.task_templates;
```
