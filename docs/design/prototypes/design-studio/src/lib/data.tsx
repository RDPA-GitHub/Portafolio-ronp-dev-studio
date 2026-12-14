import { Bot, Dumbbell, QrCode } from 'lucide-react';
import type { Project } from '../ds/special';

// Proyectos de referencia. Stacks VERIFICADOS en los repositorios (14 dic 2026); textos de la REF-002;
// estados reales. Todo sujeto a autorización del propietario antes de publicar.
export const PROJECTS: Project[] = [
  {
    name: 'RONP Gym', category: 'SaaS · Gestión', icon: <Dumbbell aria-hidden="true" />,
    summary: 'SaaS multiempresa para gestión de gimnasios.',
    status: { label: 'En desarrollo', tone: 'info' }, tech: ['java', 'spring', 'react', 'vite'],
  },
  {
    name: 'RONP Agent Center', category: 'IA · Orquestación', icon: <Bot aria-hidden="true" />,
    summary: 'Orquestador multiagente con IA.',
    status: { label: 'En desarrollo activo', tone: 'accent' }, tech: ['ts', 'react', 'vite'],
  },
  {
    name: 'UNBROKEN QR Commerce', category: 'Comercio · QR', icon: <QrCode aria-hidden="true" />,
    summary: 'Venta y control de productos con QR.',
    status: { label: 'Cliente · publicación por autorizar', tone: 'warning' }, tech: ['java', 'spring', 'react', 'postgres'],
  },
];

export const HERO_STACK = ['java', 'spring', 'react', 'rn', 'postgres', 'docker'];
