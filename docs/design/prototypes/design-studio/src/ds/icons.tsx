import { siDocker, siGithub, siOpenjdk, siPostgresql, siReact, siSpringboot, siTypescript, siVite } from 'simple-icons';

// Íconos de marcas tecnológicas: Simple Icons (CC0). Uso nominativo, sin alterar las marcas.
type SI = { title: string; path: string; hex: string };
export interface Tech { key: string; label: string; icon: SI | null; brand: string }

const svgOf = (si: SI) => (props: { title?: string }) => (
  <svg viewBox="0 0 24 24" role={props.title ? 'img' : undefined} aria-hidden={props.title ? undefined : true}>
    {props.title && <title>{props.title}</title>}
    <path d={si.path} />
  </svg>
);

export const TECH: Record<string, Tech> = {
  java: { key: 'java', label: 'Java', icon: siOpenjdk, brand: '#F89820' },
  spring: { key: 'spring', label: 'Spring Boot', icon: siSpringboot, brand: '#6DB33F' },
  react: { key: 'react', label: 'React', icon: siReact, brand: '#61DAFB' },
  rn: { key: 'rn', label: 'React Native', icon: siReact, brand: '#61DAFB' },
  postgres: { key: 'postgres', label: 'PostgreSQL', icon: siPostgresql, brand: '#4F8FD8' },
  docker: { key: 'docker', label: 'Docker', icon: siDocker, brand: '#2496ED' },
  ts: { key: 'ts', label: 'TypeScript', icon: siTypescript, brand: '#3178C6' },
  vite: { key: 'vite', label: 'Vite', icon: siVite, brand: '#9F7BFF' },
};

export function TechIcon({ tech, title }: { tech: Tech; title?: string }) {
  if (!tech.icon) return null;
  const C = svgOf(tech.icon);
  return <C title={title} />;
}

export const GithubIcon = svgOf(siGithub);

/** LinkedIn no está en Simple Icons ni en Lucide: glifo propio, genérico y monocromo ("in"). */
export function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.83v1.6h.06c.53-.95 1.84-1.95 3.79-1.95C21.2 9.4 22 11.9 22 15.1V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75V21h-4V9.75Z" />
    </svg>
  );
}
