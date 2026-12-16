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
import gymAdmin1280 from '../media/ronp-gym/admin-dashboard-1280.webp';
import gymAdmin640 from '../media/ronp-gym/admin-dashboard-640.webp';
import gymBooking1280 from '../media/ronp-gym/mobile-booking-1280.webp';
import gymBooking640 from '../media/ronp-gym/mobile-booking-640.webp';
import acAtlas1280 from '../media/ronp-agent-center/atlas-1280.webp';
import acAtlas640 from '../media/ronp-agent-center/atlas-640.webp';
import acCoordination1280 from '../media/ronp-agent-center/coordination-1280.webp';
import acCoordination640 from '../media/ronp-agent-center/coordination-640.webp';
import taTasks1280 from '../media/ronp-digital-task-app/mobile-tasks-1280.webp';
import taTasks640 from '../media/ronp-digital-task-app/mobile-tasks-640.webp';
import taSignIn1280 from '../media/ronp-digital-task-app/sign-in-1280.webp';
import taSignIn640 from '../media/ronp-digital-task-app/sign-in-640.webp';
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
  mediaType: ProjectMedia['mediaType'] = 'implementationCapture',
): ProjectMedia => ({
  id,
  projectId,
  mediaType,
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
 * (comunicado por el propietario el 15 dic 2026).
 * RONP Agent Center y RONP Gym (en desarrollo) muestran PROTOTIPOS VISUALES pedidos por el propietario
 * (15 dic 2026): maquetas HTML propias de cómo se proyectan, con sus colores y con datos de ejemplo,
 * rotuladas «Prototipo visual» en la imagen y en la interfaz (mediaType visualPrototype), nunca como
 * capturas. Gym sigue su mapa de pantallas (Gym Admin, Cycling Rooms, Gym Mobile); Agent Center, su
 * guía «Atlas de agentes» y la coordinación multiagente. Sin cifras reales, cuotas ni configuración.
 * RONP Digital Task App: capturas REALES de su versión web en el Folio usando su propio «modo
 * demostración» (usuario ficticio, datos locales del navegador, sin llamadas a la API ni cuentas
 * creadas): lista de tareas y detalle a tamaño de teléfono, y la pantalla de inicio de sesión.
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
  capture(
    'gym-proto-admin',
    [gymAdmin1280, gymAdmin640],
    1,
    {
      es: 'Prototipo del panel Gym Admin con datos de ejemplo: clases del día, reservas, check-ins con QR y ocupación semanal.',
      en: 'Gym Admin dashboard prototype with sample data: today’s classes, bookings, QR check-ins and weekly occupancy.',
    },
    { es: 'Gym Admin · datos de ejemplo', en: 'Gym Admin · sample data' },
    'ronp-gym',
    [1280, 800],
    'visualPrototype',
  ),
  capture(
    'gym-proto-booking',
    [gymBooking1280, gymBooking640],
    2,
    {
      es: 'Prototipo de la app móvil del socio: reserva de un puesto en la sala de cycling y entrada con código QR.',
      en: 'Member mobile app prototype: booking a spot in the cycling room and entry with a QR code.',
    },
    { es: 'Reserva y check-in desde el móvil', en: 'Mobile booking and check-in' },
    'ronp-gym',
    [1280, 800],
    'visualPrototype',
  ),
  capture(
    'ac-proto-atlas',
    [acAtlas1280, acAtlas640],
    1,
    {
      es: 'Prototipo de la vista Atlas de agentes: motor de políticas, decisiones permitidas, en espera o detenidas, y explicación de por qué un agente espera.',
      en: 'Agent Atlas view prototype: policy engine, allowed, held or stopped decisions, and why an agent is waiting.',
    },
    { es: 'Atlas de agentes · datos de ejemplo', en: 'Agent Atlas · sample data' },
    'ronp-agent-center',
    [1280, 800],
    'visualPrototype',
  ),
  capture(
    'ac-proto-coordination',
    [acCoordination1280, acCoordination640],
    2,
    {
      es: 'Prototipo de la coordinación multiagente: tareas por agente, entregas entre ellos y aprobación del responsable humano.',
      en: 'Multi-agent coordination prototype: tasks per agent, handoffs and the human owner’s approval.',
    },
    { es: 'Coordinación multiagente', en: 'Multi-agent coordination' },
    'ronp-agent-center',
    [1280, 800],
    'visualPrototype',
  ),
  capture(
    'ta-mobile-tasks',
    [taTasks1280, taTasks640],
    1,
    {
      es: 'RONP Digital Task App en modo demostración: lista de tareas con filtros y prioridades, y detalle de una tarea con vencimiento y acciones.',
      en: 'RONP Digital Task App in demo mode: task list with filters and priorities, and a task detail with due date and actions.',
    },
    {
      es: 'Mis tareas y detalle · modo demostración, datos ficticios',
      en: 'My tasks and detail · demo mode, fictitious data',
    },
    'ronp-digital-task-app',
    [1280, 800],
  ),
  capture(
    'ta-sign-in',
    [taSignIn1280, taSignIn640],
    2,
    {
      es: 'Pantalla de inicio de sesión de RONP Digital Task App con su logotipo, acceso con cuenta y botón de modo demostración.',
      en: 'RONP Digital Task App sign-in screen with its logo, account sign-in and a demo mode button.',
    },
    { es: 'Inicio de sesión · versión web', en: 'Sign-in · web version' },
    'ronp-digital-task-app',
    [1280, 800],
  ),
];
