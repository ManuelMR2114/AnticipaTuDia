import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Sin globals de Vitest, Testing Library no limpia el DOM automáticamente:
// cada render quedaría montado y las consultas encontrarían nodos duplicados.
afterEach(() => {
  cleanup()
})
