# HU-69 · Navegación mediante pictogramas

> Como Estudiante, quiero navegar por la aplicación mediante pictogramas para poder
> utilizar todas sus funcionalidades sin depender de la lectura de textos.

Documento de la **Tarea 69-1**: qué acciones ve el estudiante, dónde aparecen y qué
pictograma de ARASAAC las representa. Las tareas 69-2 y 69-3 se basan en esta tabla.

## Criterios

- Cada **acción** tiene un solo pictograma en toda la app. Por ejemplo, "Iniciar" y "Empezar" usan
  el mismo, aunque aparezcan en pantallas distintas.
- El pictograma va **delante y a la vista**. El texto queda como apoyo pequeño debajo, y el
  `aria-label` del botón se mantiene para los lectores de pantalla.
- Los contenidos que ya tienen su propio pictograma (las tareas, los pasos, las imágenes de
  felicitación y la contraseña de pictogramas) **no cambian**. Esta HU solo cubre la
  *navegación*: los botones y los selectores.
- Los pictogramas se guardarán en local, en `public/pictogramas/navegacion/<id>.png`, para que
  funcionen sin conexión (PWA). Mientras tanto, la URL de origen es
  `https://static.arasaac.org/pictograms/<id>/<id>_300.png`.

## Inventario de acciones

### Acceso (login del estudiante)

| Acción | Pantalla / componente | Texto actual | Pictograma ARASAAC |
|---|---|---|---|
| Elegir rol "Estudiante" | `features/auth/pages/SeleccionRol.tsx` | Estudiante | 32666 *estudiante* |
| Elegir rol "Tutor" | `SeleccionRol.tsx` | Tutor | 2457 *profesor* |
| Elegir rol "Familia" | `SeleccionRol.tsx` | Familia | 2392 *familia* |
| Elegir rol "Administrador" | `SeleccionRol.tsx` | Administrador | 7190 *ordenador* |
| Elegir clase | `features/student-login/pages/InicioSesionClase.tsx` | (nombre de la clase) | 32446 *aula* (de apoyo) |
| Volver a la pantalla anterior | `InicioSesionClase`, `SeleccionEstudiante`, `InicioSesionCodigo`, `InicioSesionPatron`, `InicioSesionPictogramas` | flecha ← (solo icono) | 31748 *volver* |
| Página anterior / siguiente | `InicioSesionClase`, `SeleccionEstudiante` | ← Anteriores / Siguientes → | 27319 *anterior* / 27331 *siguiente* |
| Borrar selección | `InicioSesionPictogramas.tsx` | Borrar selección | 2286 *borrar* |
| Entrar | `InicioSesionCodigo.tsx` | Entrar | 2742 *entrar* |

### Agenda (`features/agenda/pages/VistaAgenda.tsx`)

| Acción | Texto actual | Pictograma ARASAAC |
|---|---|---|
| Título de la pantalla | Tareas | 5898 *agenda* |
| Cerrar sesión (`BotonCerrarSesion.tsx`) | Cerrar sesión | 2806 *salir* |
| Ver hoy / volver al día actual | (etiqueta del día) | 7131 *hoy* |
| Ver la semana | Esta semana | 24601 *semana* |
| Ver el mes | Este mes | 37724 *mes* |
| Elegir día: lunes … domingo | L 15, M 16… | 6554 *lunes*, 6557 *martes*, 6563 *miércoles*, 6536 *jueves*, 6629 *viernes*, 6605 *sábado*, 6478 *domingo* |
| Ver tarea | Ver | 2474 *ver* |
| Editar tarea | Editar | 2380 *escribir* |
| Iniciar tarea | Iniciar | 5431 *comenzar* |
| Página anterior / siguiente | ← Anteriores / Siguientes → | 27319 *anterior* / 27331 *siguiente* |
| Añadir tarea | Añadir tarea | 3220 *más* |

### Recorrido de una tarea

| Acción | Pantalla / componente | Texto actual | Pictograma ARASAAC |
|---|---|---|---|
| Empezar la tarea | `ComenzarTareaView.tsx` | Empezar | 5431 *comenzar* |
| Dejarla para después | `ComenzarTareaView.tsx` | Más tarde | 32749 *después* |
| Paso anterior | `TareaEnCursoView.tsx` | ← Anterior | 27319 *anterior* |
| Paso siguiente | `TareaEnCursoView.tsx` | Siguiente → | 27331 *siguiente* |
| Pausar | `TareaEnCursoView.tsx` | Pausar | 28649 *descansar* |
| Continuar (tras la pausa) | `TareaEnCursoView.tsx`, `PausarContinuarView.tsx` | Continuar | 24998 *continuar* |
| Cancelar la tarea | `TareaEnCursoView.tsx`, `PausarContinuarView.tsx` | Cancelar | 27393 *cancelar / detener* |
| Terminar la tarea | `TareaEnCursoView.tsx` | Finalizar | 5358 *terminar* |
| Confirmar que se cancela | `ConfirmarCancelarTareaView.tsx` | Sí, cancelar | 5584 *sí* |
| No cancelar y volver | `ConfirmarCancelarTareaView.tsx` | No, volver | 5526 *no* |
| Seguir tras la felicitación | `PantallaFelicitacion.tsx` | Siguiente tarea / Continuar | 24998 *continuar* (hoy usa el icono `siguiente`) |

### Accesibilidad (`features/accessibility/BotonAccesibilidad.tsx`)

| Acción | Texto actual | Pictograma ARASAAC |
|---|---|---|
| Agrandar el texto | (icono "A") | 4658 *grande* |
| Alto contraste | (icono de medio círculo) | ARASAAC no tiene un pictograma claro: se **mantiene el icono actual** |

## Pictogramas descartados

- *pausa*: ARASAAC devuelve 36109 *descanso*, que muestra comida y se confunde con el recreo.
  Se elige 28649 *descansar*, que muestra a una persona en un sillón.
- *cancelar*: 17194 es un panel de vuelos cancelados. Se usa 27393, una X roja.
- *editar*: no hay resultado, y 8053 *cambiar* (intercambiar objetos) es engañoso. Se usa 2380
  *escribir*.
- *añadir*: 8026 y 32769 son poco claros. Se usa 3220 *más* (un "+").
- Días de la semana: se usa la serie 65xx (tira L-M-X-J-V-S-D con el día resaltado), que es
  coherente con 24601 *semana*.

## Decisiones

1. **El estudiante sigue viendo "Editar" y "Añadir tarea".** No se ocultan por rol: en la tarea
   69-3 llevarán su pictograma igual que el resto de botones.
2. **Se mantiene el texto bajo el pictograma**, en pequeño, como apoyo para quien sí lee y para
   tutores y familias.

## Licencia

Los pictogramas son de ARASAAC (https://arasaac.org): su autor es Sergio Palao y su propietario
el Gobierno de Aragón (España). Se publican bajo licencia **CC BY-NC-SA 4.0**. La atribución se muestra con
`components/ui/CreditoArasaac.tsx` en las pantallas de acceso. La tarea 69-3 la añadirá también a la
agenda.

## Implementación (Tarea 69-2)

- `public/pictogramas/navegacion/<id>.png`: copias locales a 300 px de los 34 pictogramas de la
  tabla, unos 250 KB en total. `vite.config.ts` los precachea en la PWA mediante `includeAssets`.
- `components/ui/pictogramasNavegacion.ts`: el catálogo de cada acción, con su id de ARASAAC y su
  texto de apoyo. También incluye `ACCION_POR_DIA_SEMANA`, ordenado como `getDay()`.
- `components/ui/BotonPictograma.tsx`: el botón con pictograma y texto (`tamano`: pequeno /
  normal / grande; `orientacion`: vertical / horizontal). Exporta también `PictogramaNavegacion`,
  solo la imagen, para usarla dentro de otros controles. La imagen es decorativa (`alt=""`) y el
  nombre accesible lo da el texto o el `aria-label`.

## Implementación (Tarea 69-3)

Pantallas del estudiante adaptadas a `BotonPictograma` / `PictogramaNavegacion`:

- **Acceso**: cada tarjeta de rol de `SeleccionRol` lleva su pictograma (*estudiante*, *profesor*, *familia*, *ordenador*); el pictograma de *volver* en
  el botón redondo de las cinco pantallas de acceso del alumno; paginación con *anterior* / *siguiente*
  en clase y estudiante; *borrar* en la contraseña de pictogramas; *entrar* en el login por código.
- **Agenda** (`VistaAgenda`): pictograma *agenda* junto al título; *salir* en «Cerrar sesión»
  (`BotonCerrarSesion conPictograma`, solo para el alumno); *semana* / *mes*; el pictograma de cada
  día en el selector semanal; *ver*, *editar* e *iniciar* en cada tarea; paginación; *añadir* en
  «Añadir tarea»; crédito de ARASAAC.
- **Recorrido de la tarea**: «Empezar» / «Más tarde», «Continuar» / «Cancelar» (pausa),
  «Sí, cancelar» / «No, volver», y la felicitación con *continuar*.
- **Tarea en curso**: los controles pasan de tres filas a **una sola fila** (anterior, pausar/continuar,
  cancelar y siguiente). En el último paso, *siguiente* deja su sitio a *finalizar*, así el alumno
  siempre encuentra la acción en el mismo lugar.

Se queda sin cambiar: el botón de accesibilidad (`BotonAccesibilidad`). Es un control muy pequeño
que comparten todos los roles, y para «alto contraste» no hay un pictograma claro. La cuadrícula
del mes también sigue mostrando números, porque 31 pictogramas no caben en la pantalla.

Tamaños: tras revisarlo se agrandaron los pictogramas. `pequeno` = `size-pic-lista`, `normal` =
`size-pic-miniatura` y `grande` = `size-pic-principal`. El botón redondo de volver también es más grande.
