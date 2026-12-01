import type { Pictogram } from '../../../../../packages/shared/dist/pictograms';
import { apiFetch } from './client';

// Pre-login: el backend mezcla los pictogramas del alumno (su contraseña)
// con señuelos hasta 9 en orden aleatorio y limita la ruta a 60/min, para
// que conocer el id no revele el conjunto. Usar la respuesta tal cual.
export function listarPictogramasAlumno(studentId: string): Promise<Response> {
  return apiFetch(`/pictograms/student/${encodeURIComponent(studentId)}`);
}

export function listarPictogramas():Promise<Response> {
  return apiFetch('/pictograms');
}

// Para el filtrado de pictogramas, se normaliza el texto eliminando acentos y convirtiendo a minúsculas
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filtrarPictogramas(pictogramas: Pictogram[], consulta: string): Pictogram[] {

  const texto = normalizarTexto(consulta);

  if (!texto){
    return pictogramas;
  } 
  return pictogramas.filter((pic) => normalizarTexto(pic.name).startsWith(texto));

}
