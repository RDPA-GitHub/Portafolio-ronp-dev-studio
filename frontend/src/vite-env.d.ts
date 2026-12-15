/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_CONTENT_SOURCE?: string;
  readonly VITE_API_TIMEOUT_MS?: string;
  /** «true» solo en la publicación pública: oculta el contenido pendiente de aprobación. */
  readonly VITE_PUBLIC_RELEASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
