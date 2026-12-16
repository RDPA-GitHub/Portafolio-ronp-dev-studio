import '@testing-library/jest-dom/vitest';
import { act, cleanup, configure } from '@testing-library/react';
import { afterEach, beforeAll, vi } from 'vitest';

// Las rutas diferidas se transforman al vuelo en su primera visita (lento con la caché fría, p. ej. tras
// npm ci). Se precargan una vez por archivo: el router sigue cargándolas de forma diferida, pero sin esperas
// variables que vuelvan intermitentes las pruebas.
configure({ asyncUtilTimeout: 5000 });
beforeAll(async () => {
  await Promise.all([
    import('../src/features/sections/sections.lazy'),
    import('../src/features/system/NotFoundPage.lazy'),
    import('../src/features/system/InitPage.lazy'),
    import('../src/features/skills/SkillsPage.lazy'),
    import('../src/features/skills/components/TechnologyUniverse/TechnologyUniverse'),
    import('../src/features/projects/ProjectsPage.lazy'),
    import('../src/features/projects/ProjectDetailPage.lazy'),
    import('../src/features/projects/detail/components/ArchitectureExplorer/ArchitectureExplorer'),
    import('../src/features/projects/detail/data/ronp-dev-studio.caseStudy'),
    import('../src/features/projects/components/ProjectEcosystem/ProjectEcosystem'),
  ]);
}, 60_000);

// jsdom no implementa matchMedia: preferencia de sistema simulada (claro), controlable por prueba.
export const systemTheme = { dark: false };
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string) => ({
    matches: query.includes('dark') ? systemTheme.dark : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
});

// jsdom no implementa scrollTo ni scrollIntoView (ScrollRestoration, «volver arriba», Skills).
window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

// jsdom no implementa document.fonts (la navegación remide al cargar las fuentes).
if (!('fonts' in document)) {
  Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
}

// <dialog> modal: si jsdom no lo implementa, comportamiento mínimo equivalente (atributo open).
const dialogProto = HTMLDialogElement.prototype as Partial<HTMLDialogElement>;
if (typeof dialogProto.showModal !== 'function') {
  dialogProto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  dialogProto.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

// IntersectionObserver controlable: las pruebas deciden si la página «se desplazó» más allá de un centinela.
const observers = new Set<{ target: Element | null; callback: IntersectionObserverCallback }>();
class MockIntersectionObserver {
  private readonly entry: { target: Element | null; callback: IntersectionObserverCallback };
  constructor(callback: IntersectionObserverCallback) {
    this.entry = { target: null, callback };
    observers.add(this.entry);
  }
  observe(target: Element) {
    this.entry.target = target;
  }
  disconnect() {
    observers.delete(this.entry);
  }
  unobserve() {
    /* sin efecto */
  }
  takeRecords() {
    return [];
  }
}
window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;

/** Simula que la página pasó (o no) el centinela de desplazamiento `offset` ("8px", "150vh"). */
export function scrollPast(offset: string, past: boolean) {
  act(() => {
    for (const { target, callback } of observers) {
      if (target instanceof HTMLElement && target.dataset.scrollSentinel === offset) {
        callback(
          [{ isIntersecting: !past, target } as unknown as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      }
    }
  });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset.theme;
  systemTheme.dark = false;
});
