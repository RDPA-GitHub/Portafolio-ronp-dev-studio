import type { Locale } from '../../../../../i18n/config';
import { templateSpec, type TemplateId } from '../texts';
import {
  uid,
  type Device,
  type Diagram,
  type EdgeColor,
  type FlowEdge,
  type FlowNode,
  type NodeKind,
  type PageType,
  type TableField,
} from './model';
import { projectOf, type FlowProject } from './project';

/*
 * Ejemplos listos para editar, con ids nuevos cada vez: dos flujos (uno con subproceso), un modelo
 * de base de datos y el prototipo de una aplicación móvil con pantallas enlazadas.
 */

interface PageSpec {
  readonly key: string;
  readonly name: string;
  readonly type?: PageType;
  readonly device?: Device;
  readonly parent?: string;
  readonly nodes: readonly {
    readonly kind: NodeKind;
    readonly label: string;
    readonly x: number;
    readonly y: number;
    readonly link?: string;
    readonly fields?: readonly TableField[];
    readonly w?: number;
    readonly h?: number;
  }[];
  readonly edges: readonly (readonly [number, number, string, EdgeColor])[];
}

function buildProject(pages: readonly PageSpec[], name: string, now: number): FlowProject {
  const ids = new Map(pages.map((p) => [p.key, uid('d')] as const));
  const built: Diagram[] = pages.map((spec, index) => {
    const nodes: FlowNode[] = spec.nodes.map(({ link, ...node }) => {
      const target = link ? ids.get(link) : undefined;
      return { id: uid('n'), ...node, ...(target ? { link: target } : {}) };
    });
    const edges: FlowEdge[] = [];
    for (const [from, to, label, color] of spec.edges) {
      const a = nodes[from];
      const b = nodes[to];
      if (a && b) edges.push({ id: uid('e'), from: a.id, to: b.id, label, color });
    }
    const parentId = spec.parent ? ids.get(spec.parent) : undefined;
    return {
      id: ids.get(spec.key) ?? uid('d'),
      name: index === 0 ? name : spec.name,
      ...(spec.type && spec.type !== 'flow' ? { type: spec.type } : {}),
      ...(spec.type === 'mockup' ? { device: spec.device ?? 'mobile' } : {}),
      ...(parentId ? { parentId } : {}),
      nodes,
      edges,
      createdAt: now,
      updatedAt: now,
    };
  });
  return { id: uid('p'), pages: built, createdAt: now, updatedAt: now };
}

const PAYMENT = {
  es: [
    'Pago del pedido',
    'Inicio del pago',
    'Validar la tarjeta',
    '¿Fondos suficientes?',
    'Confirmar el cargo',
    'Pago aprobado',
    'Pago rechazado',
    'Sí',
    'No',
  ],
  en: [
    'Order payment',
    'Payment starts',
    'Validate the card',
    'Enough funds?',
    'Confirm the charge',
    'Payment approved',
    'Payment declined',
    'Yes',
    'No',
  ],
} as const;

const STORE_DB = {
  es: [
    'clientes',
    'pedidos',
    'productos',
    'detalle_pedido',
    'Un cliente tiene muchos pedidos; cada pedido tiene varias líneas de detalle.',
    '1:N',
    'nombre',
    'correo',
    'cliente_id',
    'fecha',
    'total',
    'precio',
    'stock',
    'pedido_id',
    'producto_id',
    'cantidad',
  ],
  en: [
    'customers',
    'orders',
    'products',
    'order_items',
    'A customer has many orders; each order has several line items.',
    '1:N',
    'name',
    'email',
    'customer_id',
    'date',
    'total',
    'price',
    'stock',
    'order_id',
    'product_id',
    'quantity',
  ],
} as const;

const MOBILE = {
  es: [
    'App de la tienda',
    'Inicio',
    'Catálogo',
    'Detalle del producto',
    'Carro',
    'Pago confirmado',
    'Tienda',
    'Ofertas de la semana',
    'Ver catálogo',
    'Buscar productos',
    'Zapatillas urbanas | Chaqueta liviana | Mochila de viaje | Botella térmica',
    'Inicio | Catálogo | Carro',
    'Zapatillas urbanas',
    'Foto del producto',
    'Cómodas para todo el día. Talla 36 a 45.',
    'Agregar al carro',
    'Mi carro',
    '1 × Zapatillas urbanas',
    'Pagar',
    '¡Gracias por tu compra!',
    'Te enviamos el comprobante por correo.',
    'Volver al inicio',
    'Banner',
  ],
  en: [
    'Store app',
    'Home',
    'Catalogue',
    'Product detail',
    'Cart',
    'Payment confirmed',
    'Store',
    'Deals of the week',
    'Browse catalogue',
    'Search products',
    'Urban sneakers | Light jacket | Travel backpack | Thermal bottle',
    'Home | Catalogue | Cart',
    'Urban sneakers',
    'Product photo',
    'Comfortable all day long. Sizes 36 to 45.',
    'Add to cart',
    'My cart',
    '1 × Urban sneakers',
    'Pay',
    'Thanks for your purchase!',
    'We emailed you the receipt.',
    'Back to home',
    'Banner',
  ],
} as const;

const f = (name: string, type: string, key: TableField['key'] = ''): TableField => ({ name, type, key });

function flowPages(id: 'purchase' | 'approval', locale: Locale, name: string): PageSpec[] {
  const spec = templateSpec(id, locale);
  if (id !== 'purchase') return [{ key: 'main', name, nodes: spec.nodes, edges: spec.edges }];
  const t = PAYMENT[locale];
  // «Pagar el pedido» (índice 6) es un subproceso con su propia página.
  const nodes = spec.nodes.map((node, i) =>
    i === 6 ? { ...node, kind: 'subprocess' as const, link: 'pay' } : node,
  );
  return [
    { key: 'main', name, nodes, edges: spec.edges },
    {
      key: 'pay',
      name: t[0],
      parent: 'main',
      nodes: [
        { kind: 'start', label: t[1], x: 0, y: 0 },
        { kind: 'process', label: t[2], x: 0, y: 104 },
        { kind: 'decision', label: t[3], x: 0, y: 224 },
        { kind: 'process', label: t[4], x: 0, y: 352 },
        { kind: 'end', label: t[5], x: 0, y: 456 },
        { kind: 'end', label: t[6], x: 256, y: 224 },
      ],
      edges: [
        [0, 1, '', 'auto'],
        [1, 2, '', 'auto'],
        [2, 3, t[7], 'green'],
        [3, 4, '', 'auto'],
        [2, 5, t[8], 'red'],
      ],
    },
  ];
}

function databasePages(locale: Locale, name: string): PageSpec[] {
  const t = STORE_DB[locale];
  return [
    {
      key: 'main',
      name,
      type: 'database',
      nodes: [
        {
          kind: 'table',
          label: t[0],
          x: 0,
          y: 0,
          fields: [f('id', 'int', 'pk'), f(t[6], 'varchar(120)'), f(t[7], 'varchar(160)')],
        },
        {
          kind: 'table',
          label: t[1],
          x: 360,
          y: 0,
          fields: [f('id', 'int', 'pk'), f(t[8], 'int', 'fk'), f(t[9], 'date'), f(t[10], 'numeric(12,2)')],
        },
        {
          kind: 'table',
          label: t[2],
          x: 0,
          y: 232,
          fields: [f('id', 'int', 'pk'), f(t[6], 'varchar(120)'), f(t[11], 'numeric(12,2)'), f(t[12], 'int')],
        },
        {
          kind: 'table',
          label: t[3],
          x: 360,
          y: 232,
          fields: [f('id', 'int', 'pk'), f(t[13], 'int', 'fk'), f(t[14], 'int', 'fk'), f(t[15], 'int')],
        },
        { kind: 'note', label: t[4], x: 680, y: 40 },
      ],
      edges: [
        [0, 1, t[5], 'cyan'],
        [1, 3, t[5], 'cyan'],
        [2, 3, t[5], 'violet'],
      ],
    },
  ];
}

function mobilePages(locale: Locale, name: string): PageSpec[] {
  const t = MOBILE[locale];
  const nav = (x: number) => ({ kind: 'ui-nav' as const, label: t[11], x, y: 812 });
  const header = (label: string) => ({ kind: 'ui-header' as const, label, x: 195, y: 60 });
  return [
    {
      key: 'main',
      name,
      type: 'mockup',
      nodes: [
        header(t[6]),
        { kind: 'ui-image', label: t[22], x: 195, y: 200 },
        { kind: 'ui-card', label: t[7], x: 195, y: 372 },
        { kind: 'ui-button', label: t[8], x: 195, y: 476, link: 'catalog' },
        nav(195),
      ],
      edges: [],
    },
    {
      key: 'catalog',
      name: t[2],
      type: 'mockup',
      parent: 'main',
      nodes: [
        header(t[2]),
        { kind: 'ui-input', label: t[9], x: 195, y: 132 },
        { kind: 'ui-list', label: t[10], x: 195, y: 300, h: 216, link: 'detail' },
        nav(195),
      ],
      edges: [],
    },
    {
      key: 'detail',
      name: t[3],
      type: 'mockup',
      parent: 'catalog',
      nodes: [
        header(t[12]),
        { kind: 'ui-image', label: t[13], x: 195, y: 236, h: 240 },
        { kind: 'ui-text', label: t[14], x: 195, y: 400 },
        { kind: 'ui-button', label: t[15], x: 195, y: 472, link: 'cart' },
        nav(195),
      ],
      edges: [],
    },
    {
      key: 'cart',
      name: t[4],
      type: 'mockup',
      parent: 'detail',
      nodes: [
        header(t[16]),
        { kind: 'ui-list', label: t[17], x: 195, y: 160, h: 72 },
        { kind: 'ui-button', label: t[18], x: 195, y: 268, link: 'done' },
        nav(195),
      ],
      edges: [],
    },
    {
      key: 'done',
      name: t[5],
      type: 'mockup',
      parent: 'cart',
      nodes: [
        { kind: 'ui-card', label: t[19], x: 195, y: 300, h: 140 },
        { kind: 'ui-text', label: t[20], x: 195, y: 410 },
        { kind: 'ui-button', label: t[21], x: 195, y: 480, link: 'main' },
      ],
      edges: [],
    },
  ];
}

/** Proyecto de ejemplo. Los ids de plantilla se conservan por compatibilidad. */
export function buildTemplate(id: TemplateId, locale: Locale, name: string, now = Date.now()): FlowProject {
  const pages =
    id === 'database'
      ? databasePages(locale, name)
      : id === 'mobile'
        ? mobilePages(locale, name)
        : flowPages(id, locale, name);
  return buildProject(pages, name, now);
}

/** Primera página de un ejemplo (atajo para pruebas y miniaturas). */
export const templateMain = (project: FlowProject): Diagram | undefined => project.pages[0];

export { projectOf };
