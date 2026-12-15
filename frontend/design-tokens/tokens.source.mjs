// FUENTE ÚNICA de los design tokens de RONP Dev Studio (Deep Ocean Studio), definida en P001.
// Desde P002 vive en el frontend; `npm run tokens` (design-tokens/build.mjs) genera:
//   frontend/src/styles/tokens/*.css y frontend/src/styles/themes/*.css   (los consume la aplicación)
//   docs/design/design-system/{DESIGN_TOKENS.json, tokens.css, contrast-report.json}   (documentación)
// Tres niveles: primitive (valores crudos) → semantic (intención, por tema) → component (por componente).
// Cambiar un valor aquí es un cambio de identidad visual: requiere revisión del propietario.

export const primitive = {
  color: {
    ocean: {
      950: '#050D19', 925: '#081524', 900: '#0C1C30', 850: '#122740', 800: '#203A55', 750: '#2A4868',
      700: '#3A5878', 600: '#4A6380', 550: '#5B7594', 400: '#7891AC', 300: '#A8BCD2',
    },
    mist: { 200: '#D9E4F0', 150: '#EDF3FA', 100: '#F5F8FC', 50: '#F8FAFD', 0: '#FFFFFF' },
    ink: { 900: '#0B1728', 700: '#405670', 600: '#526B84', 500: '#6B819A', 400: '#8FA4BB', 300: '#A9BBCF' },
    ice: { 50: '#F4F8FF' },
    // (14 dic 2026) modo claro «Clear Ocean»: más vivo y con más contraste, a pedido del propietario
    sky2: { 50: '#F4F8FF', 100: '#EAF1FC', 150: '#E9F1FE', 200: '#D3E0F4', 25: '#FAFCFF' },
    navy: { 950: '#0A1A33', 700: '#3A5272', 600: '#455E7F', 500: '#6A82A3' },
    vivid: { cyan: '#00609A', blue: '#0054D1', blueBright: '#1468E8', blueDeep: '#0050C8', royal: '#0045B0', indigo: '#3B35D3' },
    cyan: { 300: '#67E8F9', 400: '#06D5F5', 600: '#0891B2', 700: '#0075BE', 800: '#006AAD' },
    blue: { 400: '#3AA0FF', 500: '#008BFF', 550: '#0066E0', 600: '#0057D9', 700: '#0B47C9', 800: '#123BBF' },
    green: { 400: '#34D399', 700: '#047857' },
    amber: { 400: '#FBBF24', 800: '#A14A08' },
    red: { 400: '#F87171', 700: '#B91C1C' },
    sky: { 400: '#38BDF8', 700: '#0369A1' },
  },
  font: {
    display: "'Manrope Variable', 'Manrope', ui-sans-serif, system-ui, sans-serif",
    body: "'Inter Variable', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
    mono: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace",
  },
  space: { 0: '0', 1: '4px', 2: '8px', 3: '12px', 4: '16px', 5: '20px', 6: '24px', 8: '32px', 10: '40px', 12: '48px', 16: '64px', 20: '80px', 24: '96px', 32: '128px' },
  radius: { xs: '6px', sm: '8px', md: '12px', lg: '16px', xl: '20px', '2xl': '28px', pill: '999px' },
  breakpoint: { sm: '480px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1440px', '3xl': '1920px' },
  duration: { instant: '80ms', micro: '150ms', component: '240ms', panel: '320ms', page: '420ms', ambient: '14s' },
  easing: {
    standard: 'cubic-bezier(.2, 0, 0, 1)',
    out: 'cubic-bezier(.16, 1, .3, 1)',
    in: 'cubic-bezier(.4, 0, 1, 1)',
    inout: 'cubic-bezier(.65, 0, .35, 1)',
  },
};

// Semánticos por tema: [oscuro, claro]. Las referencias {a.b.c} apuntan a primitivos.
export const semantic = {
  color: {
    background: ['{color.ocean.950}', '{color.sky2.50}'],
    'background-secondary': ['{color.ocean.925}', '{color.sky2.150}'],
    surface: ['{color.ocean.900}', '{color.mist.0}'],
    'surface-elevated': ['{color.ocean.850}', '{color.sky2.25}'],
    'surface-glass': ['rgb(12 28 48 / .62)', 'rgb(255 255 255 / .78)'],
    'surface-sunken': ['rgb(5 13 25 / .6)', '{color.sky2.100}'],
    overlay: ['rgb(3 8 16 / .72)', 'rgb(10 26 51 / .40)'],
    border: ['{color.ocean.800}', '{color.sky2.200}'],
    'border-subtle': ['rgb(6 213 245 / .10)', 'rgb(0 96 223 / .10)'],
    'border-strong': ['{color.ocean.550}', '{color.navy.500}'],
    'text-primary': ['{color.ice.50}', '{color.navy.950}'],
    'text-secondary': ['{color.ocean.300}', '{color.navy.700}'],
    'text-tertiary': ['{color.ocean.400}', '{color.navy.600}'],
    'text-on-accent': ['#FFFFFF', '#FFFFFF'],
    'text-link': ['{color.blue.400}', '{color.vivid.blue}'],
    accent: ['{color.blue.500}', '{color.vivid.blue}'],
    'accent-emphasis': ['{color.cyan.400}', '{color.vivid.cyan}'],
    'accent-strong': ['{color.cyan.300}', '{color.vivid.royal}'],
    'accent-subtle': ['rgb(0 139 255 / .14)', 'rgb(0 96 223 / .10)'],
    'action-primary': ['{color.blue.550}', '{color.vivid.blueBright}'],
    'action-primary-end': ['{color.blue.600}', '{color.vivid.blueDeep}'],
    'action-primary-hover': ['{color.blue.500}', '{color.vivid.blue}'],
    'action-secondary': ['rgb(255 255 255 / .04)', '{color.mist.0}'],
    'action-secondary-hover': ['rgb(6 213 245 / .08)', '{color.sky2.100}'],
    'state-hover': ['rgb(168 188 210 / .08)', 'rgb(0 96 223 / .06)'],
    'state-active': ['rgb(6 213 245 / .12)', 'rgb(0 96 223 / .12)'],
    'state-selected': ['rgb(0 139 255 / .18)', 'rgb(0 96 223 / .13)'],
    'disabled-bg': ['{color.ocean.850}', '{color.mist.150}'],
    'disabled-text': ['{color.ocean.600}', '{color.ink.400}'],
    focus: ['{color.cyan.300}', '{color.vivid.blue}'],
    'focus-halo': ['rgb(103 232 249 / .28)', 'rgb(0 96 223 / .24)'],
    success: ['{color.green.400}', '{color.green.700}'],
    'success-subtle': ['rgb(52 211 153 / .12)', 'rgb(4 120 87 / .08)'],
    warning: ['{color.amber.400}', '{color.amber.800}'],
    'warning-subtle': ['rgb(251 191 36 / .12)', 'rgb(161 74 8 / .08)'],
    error: ['{color.red.400}', '{color.red.700}'],
    'error-subtle': ['rgb(248 113 113 / .12)', 'rgb(185 28 28 / .07)'],
    info: ['{color.sky.400}', '{color.sky.700}'],
    'info-subtle': ['rgb(56 189 248 / .12)', 'rgb(3 105 161 / .07)'],
    'loading-base': ['{color.ocean.850}', '{color.mist.150}'],
    'loading-highlight': ['{color.ocean.800}', '{color.mist.200}'],
    selection: ['rgb(6 213 245 / .28)', 'rgb(0 96 223 / .20)'],
    'ambient-1': ['rgb(0 139 255 / .22)', 'rgb(20 104 232 / .18)'],
    'ambient-2': ['rgb(6 213 245 / .10)', 'rgb(0 180 220 / .16)'],
    // Tercera luz (solo modo claro): toque índigo que da profundidad; en oscuro es transparente.
    'ambient-3': ['rgb(0 0 0 / 0)', 'rgb(91 76 240 / .10)'],
    'grid-line': ['rgb(120 145 172 / .07)', 'rgb(0 96 223 / .06)'],
    // P004 · escena del Hero (decorativa, aria-hidden): halo del isotipo, órbitas, malla y editor de código.
    'hero-halo': ['rgb(0 139 255 / .38)', 'rgb(20 104 232 / .24)'],
    'hero-orbit': ['rgb(103 232 249 / .9)', 'rgb(0 84 209 / .8)'],
    'mesh-line': ['rgb(6 213 245 / .11)', 'rgb(0 84 209 / .10)'],
    'code-surface': ['rgb(7 17 32 / .9)', 'rgb(255 255 255 / .9)'],
    'code-border': ['rgb(6 213 245 / .16)', 'rgb(0 84 209 / .16)'],
    'code-text': ['#DCE7F5', '#1B2B45'],
    'code-muted': ['#4A6380', '#8FA4BB'],
    'code-keyword': ['#7DD3FC', '#0054D1'],
    'code-type': ['#67E8F9', '#00609A'],
    'code-function': ['#C4B5FD', '#5B3FD1'],
    'code-annotation': ['#93C5FD', '#1468E8'],
    'code-comment': ['#6B83A0', '#6A7F99'],
    // P006 · Technology Universe: un color semántico por especialidad (ícono, anillo y filete; el
    // significado siempre lo lleva también el texto) y las conexiones del grafo.
    'category-backend': ['#38BDF8', '#0369A1'],
    'category-frontend': ['#67E8F9', '#0E7490'],
    'category-mobile': ['#A78BFA', '#6D28D9'],
    'category-databases': ['#34D399', '#047857'],
    'category-architecture': ['#93C5FD', '#1D4ED8'],
    'category-devops': ['#FBBF24', '#9A4A06'],
    'category-security': ['#F87171', '#B91C1C'],
    'category-ai': ['#F0ABFC', '#A21CAF'],
    'category-hardware': ['#FDBA74', '#C2410C'],
    'graph-edge': ['rgb(103 232 249 / .30)', 'rgb(0 84 209 / .34)'],
    'graph-edge-strong': ['#67E8F9', '#0054D1'],
    'graph-node': ['rgb(10 24 42 / .92)', 'rgb(255 255 255 / .96)'],
  },
  gradient: {
    brand: ['linear-gradient(135deg, #67E8F9 0%, #06D5F5 22%, #008BFF 52%, #0057D9 78%, #123BBF 100%)',
            'linear-gradient(135deg, #00A6C8 0%, #0A84F0 38%, #0060DF 68%, #3B35D3 100%)'],
    text: ['linear-gradient(100deg, #67E8F9 0%, #06D5F5 30%, #008BFF 100%)',
           'linear-gradient(100deg, #00609A 0%, #0054D1 50%, #3B35D3 100%)'],
    // Filete superior de las tarjetas: solo en modo claro (en oscuro, sin filete).
    'card-accent': ['none', 'linear-gradient(90deg, #00A6C8 0%, #0A84F0 40%, #0054D1 70%, #3B35D3 100%)'],
    action: ['linear-gradient(180deg, #0066E0 0%, #0057D9 100%)', 'linear-gradient(180deg, #1468E8 0%, #0050C8 100%)'],
  },
  shadow: {
    sm: ['0 1px 2px rgb(0 0 0 / .45)', '0 1px 2px rgb(20 60 160 / .08)'],
    md: ['0 10px 28px -12px rgb(0 0 0 / .65)', '0 12px 32px -14px rgb(20 60 160 / .22)'],
    elevated: ['0 24px 56px -20px rgb(0 0 0 / .7), 0 0 0 1px rgb(6 213 245 / .06)', '0 24px 56px -22px rgb(20 60 160 / .28), 0 0 0 1px rgb(10 26 51 / .04)'],
    glow: ['0 0 0 1px rgb(6 213 245 / .28), 0 10px 36px -10px rgb(0 139 255 / .55)', '0 0 0 1px rgb(0 96 223 / .25), 0 12px 32px -12px rgb(0 96 223 / .45)'],
    inset: ['inset 0 1px 0 rgb(255 255 255 / .06)', 'inset 0 1px 0 rgb(255 255 255 / .9)'],
  },
};

// Tokens que no dependen del tema.
export const scale = {
  typography: {
    display: { size: 'clamp(2.75rem, 1.6rem + 4.6vw, 5.5rem)', line: '1.02', weight: '800', tracking: '-0.035em', family: 'display' },
    h1: { size: 'clamp(2.25rem, 1.6rem + 2.8vw, 3.75rem)', line: '1.08', weight: '800', tracking: '-0.03em', family: 'display' },
    h2: { size: 'clamp(1.875rem, 1.45rem + 1.9vw, 3rem)', line: '1.12', weight: '750', tracking: '-0.025em', family: 'display' },
    h3: { size: 'clamp(1.5rem, 1.3rem + 1vw, 2.125rem)', line: '1.2', weight: '700', tracking: '-0.02em', family: 'display' },
    h4: { size: 'clamp(1.25rem, 1.15rem + .5vw, 1.5rem)', line: '1.3', weight: '700', tracking: '-0.01em', family: 'display' },
    h5: { size: '1.125rem', line: '1.4', weight: '650', tracking: '0', family: 'display' },
    h6: { size: '1rem', line: '1.4', weight: '650', tracking: '0.01em', family: 'display' },
    subtitle: { size: 'clamp(1.125rem, 1.05rem + .4vw, 1.375rem)', line: '1.5', weight: '500', tracking: '-0.005em', family: 'body' },
    'body-lg': { size: '1.125rem', line: '1.7', weight: '400', tracking: '0', family: 'body' },
    body: { size: '1rem', line: '1.65', weight: '400', tracking: '0', family: 'body' },
    'body-sm': { size: '.875rem', line: '1.6', weight: '400', tracking: '0', family: 'body' },
    label: { size: '.8125rem', line: '1.3', weight: '600', tracking: '.01em', family: 'body' },
    overline: { size: '.75rem', line: '1.3', weight: '600', tracking: '.16em', family: 'body' },
    button: { size: '.9375rem', line: '1', weight: '600', tracking: '.005em', family: 'body' },
    code: { size: '.875rem', line: '1.65', weight: '450', tracking: '0', family: 'mono' },
    meta: { size: '.75rem', line: '1.5', weight: '500', tracking: '.02em', family: 'mono' },
  },
  spacing: { '3xs': '{space.1}', '2xs': '{space.2}', xs: '{space.3}', sm: '{space.4}', md: '{space.6}', lg: '{space.8}', xl: '{space.12}', '2xl': '{space.16}', '3xl': '{space.24}',
    section: 'clamp(4rem, 2.6rem + 6vw, 8rem)', gutter: 'clamp(16px, 1rem + 1vw, 24px)', 'page-margin': 'clamp(16px, 4vw, 48px)' },
  size: {
    'content-max': '1320px', 'content-wide': '1600px', 'content-prose': '68ch', 'nav-height': '72px', 'nav-height-mobile': '64px',
    'touch-min': '44px', 'control-sm': '36px', 'control-md': '44px', 'control-lg': '52px', 'icon-sm': '16px', 'icon-md': '20px', 'icon-lg': '24px',
  },
  border: { thin: '1px', thick: '2px', focus: '2px', 'focus-offset': '3px' },
  opacity: { disabled: '.48', muted: '.72', glass: '.62', overlay: '.72', watermark: '.06' },
  blur: { glass: '16px', overlay: '6px', ambient: '80px' },
  z: { base: '0', raised: '1', sticky: '100', header: '200', dropdown: '300', drawer: '400', overlay: '500', modal: '600', toast: '700', tooltip: '800', 'skip-link': '900' },
};

// Tokens de componente: siempre apuntan a semánticos (var(--…)).
export const component = {
  button: {
    'height-sm': 'var(--size-control-sm)', 'height-md': 'var(--size-control-md)', 'height-lg': 'var(--size-control-lg)',
    radius: 'var(--radius-md)', 'padding-x': 'var(--spacing-md)', gap: 'var(--spacing-2xs)',
    'primary-bg': 'var(--gradient-action)', 'primary-text': 'var(--color-text-on-accent)', 'primary-shadow': 'var(--shadow-glow)',
    'secondary-bg': 'var(--color-action-secondary)', 'secondary-border': 'var(--color-border)',
  },
  card: { radius: 'var(--radius-xl)', padding: 'clamp(20px, 1rem + 1vw, 28px)', bg: 'var(--color-surface-glass)', border: 'var(--color-border-subtle)', shadow: 'var(--shadow-md)', 'hover-shadow': 'var(--shadow-elevated)' },
  input: { height: 'var(--size-control-lg)', radius: 'var(--radius-md)', bg: 'var(--color-surface)', border: 'var(--color-border-strong)', 'border-focus': 'var(--color-focus)' },
  nav: { height: 'var(--size-nav-height)', 'pill-radius': 'var(--radius-pill)', 'pill-active-bg': 'var(--color-state-selected)', 'pill-active-border': 'var(--color-accent-emphasis)' },
  chip: { radius: 'var(--radius-pill)', height: '28px' },
  tooltip: { bg: 'var(--color-text-primary)', text: 'var(--color-background)', radius: 'var(--radius-sm)' },
  focus: { ring: '0 0 0 var(--border-focus) var(--color-background), 0 0 0 calc(var(--border-focus) + var(--border-focus-offset)) var(--color-focus)' },
};
