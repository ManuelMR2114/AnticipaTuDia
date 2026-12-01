/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = resolve(__dirname, '..');
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), 'utf8');

describe('configuración PWA y documento HTML', () => {
  it('el documento está en español y se titula como la app', () => {
    const html = leer('index.html');

    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<title>AnticipaTuDía');
    expect(html).not.toContain('<title>web</title>');
  });

  it('los iconos que promete el manifest existen en public/', () => {
    const viteConfig = leer('vite.config.ts');
    const iconos = [...viteConfig.matchAll(/src: '([^']+\.png)'/g)].map((m) => m[1]);

    expect(iconos.length).toBeGreaterThan(0);
    for (const icono of iconos) {
      expect(existsSync(resolve(raiz, 'public', icono)), icono).toBe(true);
    }
  });

  it('edge: el favicon enlazado en el HTML también existe', () => {
    const html = leer('index.html');
    const favicon = /href="\/([^"]*favicon[^"]*)"/.exec(html)?.[1];

    expect(favicon).toBeTruthy();
    expect(existsSync(resolve(raiz, 'public', favicon as string))).toBe(true);
  });
});
