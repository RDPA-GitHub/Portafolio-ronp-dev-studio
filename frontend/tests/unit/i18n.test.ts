import { describe, expect, it } from 'vitest';
import {
  format,
  initialLocaleRedirect,
  localeFromPath,
  localePath,
  messages,
  switchLocalePath,
} from '../../src/i18n/config';

const keys = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('i18n', () => {
  it('español e inglés tienen exactamente las mismas claves y ningún texto vacío', () => {
    expect(keys(messages.en)).toEqual(keys(messages.es));
    for (const locale of ['es', 'en'] as const) {
      const values = keys(messages[locale]).map((path) =>
        path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], messages[locale]),
      );
      expect(values.every((v) => typeof v === 'string' && v.trim() !== '')).toBe(true);
    }
  });

  it('obtiene el idioma de la URL (español por defecto)', () => {
    expect(localeFromPath('/')).toBe('es');
    expect(localeFromPath('/proyectos')).toBe('es');
    expect(localeFromPath('/en')).toBe('en');
    expect(localeFromPath('/en/projects')).toBe('en');
    expect(localeFromPath('/english')).toBe('es');
  });

  it('cambia de idioma conservando la página', () => {
    expect(switchLocalePath('/', 'en')).toBe('/en');
    expect(switchLocalePath('/proyectos', 'en')).toBe('/en/proyectos');
    expect(switchLocalePath('/en', 'es')).toBe('/');
    expect(switchLocalePath('/en/proyectos', 'es')).toBe('/proyectos');
    expect(switchLocalePath('/en/x', 'en')).toBe('/en/x');
  });

  it('interpola valores y deja intactas las claves desconocidas', () => {
    expect(format('Hola {name}, {n} {otro}', { name: 'Ana', n: 2 })).toBe('Hola Ana, 2 {otro}');
  });

  it('construye rutas por idioma', () => {
    expect(localePath('es', '')).toBe('/');
    expect(localePath('en', '')).toBe('/en');
    expect(localePath('es', 'proyectos')).toBe('/proyectos');
    expect(localePath('en', '/proyectos')).toBe('/en/proyectos');
  });

  it('aplica la preferencia de idioma guardada solo al entrar por la portada', () => {
    expect(initialLocaleRedirect('/', 'en')).toBe('/en');
    expect(initialLocaleRedirect('/', 'es')).toBeNull();
    expect(initialLocaleRedirect('/', null)).toBeNull();
    expect(initialLocaleRedirect('/', 'fr')).toBeNull();
    expect(initialLocaleRedirect('/', '"><script>')).toBeNull();
    expect(initialLocaleRedirect('/proyectos', 'en')).toBeNull();
  });
});
