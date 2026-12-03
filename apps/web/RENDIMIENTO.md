# Problemas de rendimiento detectados

> Fecha: 2026-12-03. Estado: **pendiente, sin corregir**. Este documento solo
> registra el diagnóstico para retomarlo más adelante; no se ha aplicado
> ningún cambio de código asociado.
>
> Contexto: frontend desplegado en Vercel, backend NestJS en Railway y base
> de datos en Supabase. Síntoma observado: la aplicación va lenta "a veces",
> sobre todo en las primeras cargas tras un rato sin uso.
>
> Marca cada punto con `[x]` cuando esté hecho.

## Lo que NO es el problema

- **No hay doble autenticación en el frontend.** `leerSesion()` en
  `src/features/auth/session.ts` solo lee y parsea `sessionStorage` en local,
  sin peticiones de red. `RutaProtegida` repite esa lectura local cada 30 s
  para detectar la caducidad del token; su coste es despreciable.
- **El login es una única petición** (`POST /auth/login` o
  `POST /auth/student/login` desde `src/lib/api/auth.ts`).
- **`StrictMode` duplica los efectos solo en desarrollo** (`src/main.tsx`).
  En el build de producción de Vercel ese doble montaje no ocurre, así que no
  explica la lentitud en producción (sí puede despistar al medir en local).

---

## Problemas por orden de impacto

- [ ] **1. La agenda pide sus tareas dos veces en cada visita (frontend).**
  En `src/features/agenda/pages/AgendaEstudiantePage.tsx`, el `useEffect` que
  llama a `listarAgenda` incluye `tareas.length` en su array de dependencias.
  Cuando la primera respuesta pasa el estado de 0 a N tareas, la dependencia
  cambia, el efecto se redispara y se repite el mismo `GET /tasks`. Es la
  petición más pesada (RPC `get_agenda` en el backend) pagada dos veces por
  pantalla.
  *Corrección prevista:* quitar `tareas.length` de las dependencias (y de la
  lectura dentro del efecto, usando forma funcional o un `useRef`).

- [ ] **2. Doble verificación de autenticación en el backend, en cada petición.**
  `SupabaseAuthGuard.canActivate`
  (`apps/api/src/auth/guards/supabase-auth.guard.ts`) hace dos viajes de red a
  Supabase antes de atender la petición real: `admin.auth.getUser(token)`
  para validar el JWT y una consulta a `profiles` para obtener el rol y
  comprobar que la cuenta no está de baja. Después viene la consulta de datos
  (p. ej. el RPC `get_agenda`), así que cada llamada autenticada paga al
  menos tres viajes secuenciales Railway → Supabase.
  *Corrección prevista:* verificar el JWT localmente con la clave pública /
  JWKS de Supabase en lugar de `getUser` por petición, y valorar una caché
  corta (30–60 s) del perfil/rol. Mantener la comprobación de baja, que es un
  requisito de seguridad: no eliminar la segunda consulta sin sustituto.

- [ ] **3. Pictogramas sin caché: lista completa en cada montaje (frontend).**
  `VistaAgenda` (`src/features/agenda/pages/VistaAgenda.tsx`) llama a
  `listarPictogramas()` (`GET /pictograms`, catálogo completo) en un
  `useEffect` con dependencias vacías cada vez que se monta la vista, sin
  caché en memoria ni en el service worker. Se suma en paralelo a la carga de
  la agenda (y con el problema 1, esa carga ya va duplicada).
  *Corrección prevista:* cachear el catálogo en memoria a nivel de módulo o
  de proveedor (los pictogramas cambian rara vez), o subir la petición a un
  nivel que no se remonte al navegar.

- [ ] **4. Flujo de acceso del alumnado secuencial y sin caché (frontend).**
  La entrada es una cascada: `GET /classrooms`
  (`InicioSesionClase`), después `GET /classrooms/:id/login-students`
  (`SeleccionEstudiante`) y por último el `POST` de login. Ninguna respuesta
  se cachea: volver atrás y avanzar de nuevo repite las dos primeras
  llamadas. En una tablet de aula con wifi mediocre, cada paso espera al
  anterior.
  *Corrección prevista:* cachear aulas y alumnos por aula en memoria durante
  la sesión de navegación (con invalidación al completar el login).

- [ ] **5. Arranques en frío e infraestructura (Railway / Supabase).**
  El "lento a veces, luego va bien" es el patrón típico de instancia fría:
  tras un periodo sin tráfico, la primera petición paga el despertar de
  Railway más el arranque de NestJS. Se suma la distancia de red: si la
  región de Railway no coincide con la del proyecto de Supabase, cada viaje
  del problema 2 cuesta más.
  *A verificar antes de tocar nada:* región del proyecto en Supabase frente
  a la región del servicio en Railway, plan de Railway (si la instancia se
  duerme) y tiempos de la primera petición tras inactividad en los logs.

---

## Cómo verificar cada problema antes de corregirlo

1. **Petición duplicada (problema 1):** en producción, abrir la pestaña
   *Network* del navegador, entrar en una agenda y contar cuántas veces sale
   el mismo `GET /tasks` con el mismo `studentId`. Esperado hoy: 2.
2. **Coste del guard (problema 2):** medir el tiempo total de un
   `GET /tasks` y compararlo con el de un endpoint público equivalente
   (`GET /classrooms`); la diferencia es, en gran parte, la doble
   verificación. Los logs de Railway permiten ver la duración por petición.
3. **Arranque en frío (problema 5):** dejar la app sin uso 15–30 minutos y
   cronometrar la primera petición (`/api/health` sirve como sonda). Si la
   primera tarda segundos y las siguientes milisegundos, es frío de
   infraestructura, no de código.
4. **Pictogramas y cascada de acceso (problemas 3 y 4):** en *Network*,
   navegar atrás y adelante en el flujo de clase/alumno y contar las
   repeticiones de `GET /classrooms` y `GET /pictograms`.

## Orden de corrección recomendado

1. Problema 1 (una línea, impacto seguro e inmediato).
2. Problema 3 (caché en memoria del catálogo de pictogramas).
3. Problema 5 (verificar regiones y plan; puede ser solo configuración).
4. Problema 2 (verificación local del JWT; más delicado, requiere pruebas).
5. Problema 4 (caché del flujo de acceso; menor impacto, último).
