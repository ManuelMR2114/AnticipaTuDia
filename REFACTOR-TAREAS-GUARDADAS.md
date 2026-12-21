# Refactor: autoría de tareas y "Tareas guardadas"

## Motivación
Según las HU (11, 12 y 16), el familiar, el tutor y el especialista pueden añadir tareas al alumno. Cada uno solo puede modificar las que ha creado él, para trabajar la autonomía del niño. La aplicación incumplía esto de tres formas:
- **El familiar veía "Añadir tarea" pero se le denegaba**, tanto en la base de datos como en la API.
- **La interfaz no distinguía quién creó cada tarea.** Cualquier adulto veía el botón "Editar", aunque luego la base de datos no le dejara.
- **No había forma de crear una tarea una vez y reutilizarla.** El tutor elegía entre un catálogo fijo escrito en el código, y el resto de adultos lo escribía todo cada vez.

## Decisiones y razonamiento
1. **Ampliar los permisos en vez de duplicarlos.** Se añade `family` a `private.is_staff_of`. Ya era la comprobación central de crear, borrar y modificar, así que la regla queda en un solo sitio.
2. **Mostrar quién creó la tarea (`createdBy`).** Lo usa solo la interfaz. La seguridad sigue en la base de datos (RLS y triggers), pero sin este dato la pantalla no puede saber qué tareas puede editar cada adulto.
3. **Botones iguales en todas las filas (opción C+D).** A estos alumnos les cuesta más que unas tareas tengan botones y otras no. Por eso en la lista todas las filas tienen los mismos botones:
   - "Editar" pasa a la pantalla de detalle.
   - "Iniciar" solo lo ve el alumno.
   - Si la tarea es de otra persona, el detalle lo explica en vez de ocultarlo sin más.
4. **Tareas guardadas en una tabla nueva, sin tocar `tasks` ni `subtasks`.** La tarea guardada es solo el contenido: título, descripción, pictograma y pasos. Al usarla se rellenan alumno, día y horas, y se envía por las mismas llamadas de siempre (`POST /tasks` y `POST /tasks/assign`). Así:
   - no hay que migrar las tareas existentes,
   - el flujo actual no corre ningún riesgo,
   - borrar una tarea guardada no afecta a las ya asignadas.
5. **Una sola pantalla de tareas guardadas para todos los adultos**, con la misma estructura para cada rol. Se entra desde el menú del tutor y desde un botón en `/mis-alumnos`. No lleva pictograma nuevo.
6. **Reutilizar el formulario de tarea con un "modo guardada"**, que oculta la fecha y las horas, en vez de crear otro formulario. Así se mantienen la misma accesibilidad, el selector de pictogramas y la paginación de pasos.
7. **Dos formas de usar una tarea guardada.**
   - El tutor, en "Asignar tareas", elige una en un desplegable que sustituye al catálogo fijo, y añade la hora de fin.
   - Cualquier adulto, en "Añadir tarea" de la agenda, puede rellenar el formulario con una. "Crear ahora" sigue igual que antes y no guarda nada.

## Cambios por capa

### Base de datos (Supabase), con su SQL de deshacer en `CAMBIOS-BD.md`
| # | Migración | Qué hace |
|---|---|---|
| 1 | `is_staff_of_incluye_family` | Añade `family` a los roles y relaciones de `private.is_staff_of` |
| 2 | `get_agenda_devuelve_created_by` | Añade `created_by` a lo que devuelve `get_agenda` |
| 3 | `crear_task_templates` | Crea la tabla `task_templates`: el permiso es solo de su creador, se valida título, descripción y pasos, y `updated_at` se actualiza solo |

### Paquete compartido (`packages/shared/src`)
- `tasks.ts`: `Task.createdBy`.
- `templates.ts` (nuevo): `TaskTemplate`, `CreateTaskTemplateRequest` y `UpdateTaskTemplateRequest`.
- `index.ts`: exporta los tipos de `templates`.

### API (`apps/api/src`)
- `tareas/tareas.controller.ts`: `family` en los `@Roles` de crear, asignar, modificar, borrar y fijar subtareas.
- `tareas/tareas.service.ts` y `tareas.service.spec.ts`: devuelve `created_by` y lo pasa a `createdBy`.
- `plantillas/` (nuevo):
  - endpoints `GET`, `GET :id`, `POST`, `PATCH :id` y `DELETE :id` en `/task-templates`,
  - usa el token del usuario, así que aplica RLS,
  - en el PATCH, un campo ausente no se toca y `null` lo borra.
  - Archivos:
    - `plantillas.controller.ts`,
    - `plantillas.service.ts`,
    - `plantillas.module.ts`,
    - `create-template.dto.ts`,
    - `update-template.dto.ts`,
    - los tests `plantillas.service.spec.ts` y `plantillas.dto.spec.ts`.
- `app.module.ts`: registra `TaskTemplatesModule`.

### Web (`apps/web/src`)
**Autoría y botones (C+D)**
- `features/agenda/pages/estadoAgenda.ts`: `TareaAgenda.createdBy`.
- `features/agenda/pages/VistaAgenda.tsx`: quita "Editar" de la lista y añade la prop `puedeIniciar`.
- `features/agenda/pages/AgendaEstudiantePage.tsx`: `puedeIniciar` solo para el alumno.
- `features/agenda/pages/ModificarTareaPage.tsx`:
  - "Editar" dentro del detalle, solo para el creador.
  - Si la tarea es de otra persona, solo lectura con un aviso.
- `features/tutor/pages/EliminarTareasTutor.tsx`: solo lista las tareas que creó el usuario.

**Tareas guardadas**
- `lib/api/templates.ts` (nuevo): las llamadas a `/task-templates`.
- `features/tareas-guardadas/` (nuevo):
  - `TareasGuardadasPage.tsx`: lista con flechas, Editar y Borrar con la confirmación en la propia fila, y Crear.
  - `useTareasGuardadas.ts`: carga la lista. Se puede desactivar, para que el alumno no haga ninguna llamada.
  - `guardarTareaGuardada.ts`: crea o modifica.
  - `tareasGuardadas.ts`: las rutas y la conversión de pasos a subtareas.
- `features/agenda/pages/NuevaTareaPage.tsx`:
  - prop `modo="guardada"`,
  - el desplegable "Usar una tarea guardada" en la agenda,
  - si se recarga la página de editar, vuelve a la lista.
- `features/agenda/pages/guardarTarea.ts`: exporta `aPasos` para reutilizarla.
- `features/tutor/pages/AsignarTareasTutor.tsx`: "Elegir tarea" con las tareas guardadas y la hora de fin (`endsAt`).
- `features/tutor/pages/PanelTutor.tsx`: entrada "Tareas guardadas" en el menú.
- `features/mis-alumnos/pages/MisAlumnosPage.tsx`: botón "Tareas guardadas".
- `app/router.tsx`: rutas `/tareas-guardadas`, `/nueva` y `/:id/editar`, para tutor, profesor, especialista y familia.

**Tests**
- Nuevos: `lib/api/templates.test.ts` y `features/tareas-guardadas/TareasGuardadas.test.tsx`.
- Ajustados: `estadoAgenda.test.ts`, `AgendaEstudiantePage.test.tsx` y `ModificarTareaPage.test.tsx`.

## Compatibilidad
- Las tablas `tasks` y `subtasks` no cambian, y las tareas existentes siguen funcionando.
- En la API solo se añaden cosas: un campo nuevo (`createdBy`), endpoints nuevos y un rol más (`family`) en los permisos.

## Verificación
- La API compila y pasan sus 142 tests.
- La web compila, pasan sus 182 tests y oxlint no marca nada.
- **Sin probar todavía:** contra Supabase real y en el navegador.

## Pendiente
- `pnpm build` para compilar el paquete compartido.
- La prueba completa contra Supabase.
- Borrar `features/tutor/hooks/tareasCatalogo.ts`, que ya no se usa.
- Tests de `AsignarTareasTutor`.
