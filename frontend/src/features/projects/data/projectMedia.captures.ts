/*
 * Capturas PENDIENTES de autorización. En una publicación pública (VITE_PUBLIC_RELEASE=true) la
 * build reemplaza este módulo por uno vacío (vite.config.ts): ni el código ni las imágenes llegan al
 * paquete publicado. Solo se importa desde projectMedia.ts.
 */
import type { Localized, ProjectMedia } from '../types/project.types';
import homeDark1440 from '../media/ronp-dev-studio/home-dark-1440.webp';
import homeDark720 from '../media/ronp-dev-studio/home-dark-720.webp';
import skillsUniverse1440 from '../media/ronp-dev-studio/skills-universe-1440.webp';
import skillsUniverse720 from '../media/ronp-dev-studio/skills-universe-720.webp';
import about1440 from '../media/ronp-dev-studio/about-1440.webp';
import about720 from '../media/ronp-dev-studio/about-720.webp';
import homeLight1440 from '../media/ronp-dev-studio/home-light-1440.webp';
import homeLight720 from '../media/ronp-dev-studio/home-light-720.webp';
import ubDashboard1280 from '../media/unbroken-qr-commerce/dashboard-dark-1280.webp';
import ubDashboard640 from '../media/unbroken-qr-commerce/dashboard-dark-640.webp';
import ubProducts1280 from '../media/unbroken-qr-commerce/products-dark-1280.webp';
import ubProducts640 from '../media/unbroken-qr-commerce/products-dark-640.webp';
import ubMobile1280 from '../media/unbroken-qr-commerce/mobile-checkout-dark-1280.webp';
import ubMobile640 from '../media/unbroken-qr-commerce/mobile-checkout-dark-640.webp';

const capture = (
  id: string,
  [large, small]: readonly [string, string],
  order: number,
  altText: Localized,
  caption: Localized,
  projectId = 'ronp-dev-studio',
  [width, height]: readonly [number, number] = [1440, 900],
): ProjectMedia => ({
  id,
  projectId,
  mediaType: 'implementationCapture',
  format: 'image',
  source: { src: large, width, height },
  thumbnail: { src: small, width: width / 2, height: height / 2 },
  altText,
  caption,
  displayOrder: order,
  publicationAuthorized: false,
  verification: 'pending',
  visible: true,
});

/**
 * Recursos multimedia (§16). Solo capturas REALES de este portafolio en funcionamiento (tomadas de
 * la build en Chromium, sin datos privados ni direcciones) y de UNBROKEN QR Commerce: capturas de su
 * manual de usuario (docs/user-manual/capturas, 12 dic 2026), tomadas del software implementado en su
 * entorno de PRUEBA con datos sintéticos (rótulos «E2E», pagos simulados); se descartaron las de diseño
 * (P003) y la del QR (muestra una dirección localhost). El cliente autorizó publicar imágenes
 * (comunicado por el propietario el 15 dic 2026). RONP Agent Center, RONP Gym y RONP Digital Task App
 * no tienen capturas: se muestran con una composición de marca rotulada como tal.
 * `publicationAuthorized: false` hasta que el propietario las apruebe.
 */
export const PENDING_CAPTURES: readonly ProjectMedia[] = [
  capture(
    'rds-home-dark',
    [homeDark1440, homeDark720],
    1,
    {
      es: 'Portada de RONP Dev Studio en modo oscuro: presentación de Ronald Peña junto al isotipo RONP.',
      en: 'RONP Dev Studio home page in dark mode: Ronald Peña’s introduction next to the RONP isotype.',
    },
    { es: 'Portada · modo oscuro (P004)', en: 'Home page · dark mode (P004)' },
  ),
  capture(
    'rds-skills-universe',
    [skillsUniverse1440, skillsUniverse720],
    2,
    {
      es: 'Página Skills: RONP Technology Universe con el núcleo RONP y nueve especialidades.',
      en: 'Skills page: RONP Technology Universe with the RONP core and nine specialties.',
    },
    { es: 'Technology Universe (P006)', en: 'Technology Universe (P006)' },
  ),
  capture(
    'rds-about',
    [about1440, about720],
    3,
    {
      es: 'Página Sobre mí: perfil profesional de Ronald Peña con una composición de retrato.',
      en: 'About page: Ronald Peña’s professional profile with a portrait composition.',
    },
    { es: 'Sobre mí (P005)', en: 'About (P005)' },
  ),
  capture(
    'rds-home-light',
    [homeLight1440, homeLight720],
    4,
    {
      es: 'Portada de RONP Dev Studio en modo claro.',
      en: 'RONP Dev Studio home page in light mode.',
    },
    { es: 'Portada · modo claro (P004)', en: 'Home page · light mode (P004)' },
  ),
  capture(
    'ub-dashboard',
    [ubDashboard1280, ubDashboard640],
    1,
    {
      es: 'Dashboard del portal administrativo de UNBROKEN en el entorno de prueba: ventas, margen estimado, cobros y aviso de datos de prueba.',
      en: 'UNBROKEN admin portal dashboard in the test environment: sales, estimated margin, collections and a test-data notice.',
    },
    {
      es: 'Dashboard · entorno de prueba, datos sintéticos',
      en: 'Dashboard · test environment, synthetic data',
    },
    'unbroken-qr-commerce',
    [1280, 800],
  ),
  capture(
    'ub-products',
    [ubProducts1280, ubProducts640],
    2,
    {
      es: 'Catálogo de productos del portal de UNBROKEN con un producto de prueba, precio, costo, stock y estado.',
      en: 'UNBROKEN portal product catalog with a test product, price, cost, stock and status.',
    },
    { es: 'Catálogo de productos · entorno de prueba', en: 'Product catalog · test environment' },
    'unbroken-qr-commerce',
    [1280, 800],
  ),
  capture(
    'ub-mobile-checkout',
    [ubMobile1280, ubMobile640],
    3,
    {
      es: 'Compra desde el móvil tras escanear el QR: ficha del producto y pago de prueba aprobado (simulado, sin cobro real).',
      en: 'Mobile purchase after scanning the QR code: product page and an approved test payment (simulated, no real charge).',
    },
    {
      es: 'Compra desde el móvil · dos pantallas reales, pago simulado',
      en: 'Mobile purchase · two real screens, simulated payment',
    },
    'unbroken-qr-commerce',
    [1280, 800],
  ),
];
