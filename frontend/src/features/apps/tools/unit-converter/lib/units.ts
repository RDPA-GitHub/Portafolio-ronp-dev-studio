/*
 * Unidades físicas del conversor. Cada unidad lineal se expresa por su factor hacia la unidad base
 * de su categoría (valor_base = valor × factor). Factores exactos por definición (SI, NIST SP 811)
 * salvo donde se indica. La temperatura no es lineal y tiene su propia conversión.
 */

export const CATEGORY_IDS = [
  'currency',
  'length',
  'mass',
  'temperature',
  'volume',
  'area',
  'speed',
  'time',
  'data',
  'pressure',
  'energy',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];
export type PhysicalCategory = Exclude<CategoryId, 'currency'>;

export interface PhysicalUnit {
  readonly id: string;
  readonly symbol: string;
  /** Valor de 1 unidad en la unidad base de la categoría (no se usa en temperatura). */
  readonly factor: number;
}

const u = (id: string, symbol: string, factor: number): PhysicalUnit => ({ id, symbol, factor });

export const UNITS: Readonly<Record<PhysicalCategory, readonly PhysicalUnit[]>> = {
  // base: metro
  length: [
    u('mm', 'mm', 0.001),
    u('cm', 'cm', 0.01),
    u('m', 'm', 1),
    u('km', 'km', 1000),
    u('in', 'in', 0.0254),
    u('ft', 'ft', 0.3048),
    u('yd', 'yd', 0.9144),
    u('mi', 'mi', 1609.344),
    u('nmi', 'NM', 1852),
  ],
  // base: kilogramo
  mass: [
    u('mg', 'mg', 1e-6),
    u('g', 'g', 0.001),
    u('kg', 'kg', 1),
    u('t', 't', 1000),
    u('oz', 'oz', 0.028349523125),
    u('lb', 'lb', 0.45359237),
    u('st', 'st', 6.35029318),
  ],
  temperature: [u('c', '°C', 1), u('f', '°F', 1), u('k', 'K', 1)],
  // base: litro (medidas de EE. UU. para cocina y galón)
  volume: [
    u('ml', 'ml', 0.001),
    u('cl', 'cl', 0.01),
    u('l', 'l', 1),
    u('m3', 'm³', 1000),
    u('tsp', 'cdta', 0.00492892159375),
    u('tbsp', 'cda', 0.01478676478125),
    u('floz', 'fl oz', 0.0295735295625),
    u('cup', 'taza', 0.2365882365),
    u('pt', 'pt', 0.473176473),
    u('gal', 'gal', 3.785411784),
  ],
  // base: metro cuadrado
  area: [
    u('cm2', 'cm²', 1e-4),
    u('m2', 'm²', 1),
    u('ha', 'ha', 10_000),
    u('km2', 'km²', 1_000_000),
    u('in2', 'in²', 0.00064516),
    u('ft2', 'ft²', 0.09290304),
    u('yd2', 'yd²', 0.83612736),
    u('ac', 'ac', 4046.8564224),
    u('mi2', 'mi²', 2_589_988.110336),
  ],
  // base: metro por segundo
  speed: [
    u('ms', 'm/s', 1),
    u('kmh', 'km/h', 1 / 3.6),
    u('mph', 'mph', 0.44704),
    u('kn', 'kn', 1852 / 3600),
    u('fts', 'ft/s', 0.3048),
  ],
  // base: segundo (mes y año: promedios del calendario gregoriano, 365,2425 días)
  time: [
    u('ms', 'ms', 0.001),
    u('s', 's', 1),
    u('min', 'min', 60),
    u('h', 'h', 3600),
    u('d', 'd', 86_400),
    u('wk', 'sem', 604_800),
    u('mo', 'mes', 2_629_746),
    u('yr', 'año', 31_556_952),
  ],
  // base: byte (prefijos decimales SI y binarios IEC)
  data: [
    u('bit', 'bit', 0.125),
    u('B', 'B', 1),
    u('KB', 'kB', 1e3),
    u('MB', 'MB', 1e6),
    u('GB', 'GB', 1e9),
    u('TB', 'TB', 1e12),
    u('KiB', 'KiB', 1024),
    u('MiB', 'MiB', 1024 ** 2),
    u('GiB', 'GiB', 1024 ** 3),
    u('TiB', 'TiB', 1024 ** 4),
  ],
  // base: pascal
  pressure: [
    u('pa', 'Pa', 1),
    u('kpa', 'kPa', 1000),
    u('bar', 'bar', 100_000),
    u('atm', 'atm', 101_325),
    u('psi', 'psi', 6894.757293168),
    u('mmhg', 'mmHg', 133.322387415),
  ],
  // base: joule (caloría termoquímica; BTU de la tabla internacional)
  energy: [
    u('j', 'J', 1),
    u('kj', 'kJ', 1000),
    u('cal', 'cal', 4.184),
    u('kcal', 'kcal', 4184),
    u('wh', 'Wh', 3600),
    u('kwh', 'kWh', 3_600_000),
    u('btu', 'BTU', 1055.05585262),
  ],
};

/** Par inicial de cada categoría (desde → hacia). */
export const DEFAULT_PAIR: Readonly<Record<CategoryId, readonly [string, string]>> = {
  currency: ['USD', 'CLP'],
  length: ['m', 'ft'],
  mass: ['kg', 'lb'],
  temperature: ['c', 'f'],
  volume: ['l', 'gal'],
  area: ['m2', 'ft2'],
  speed: ['kmh', 'mph'],
  time: ['h', 'min'],
  data: ['GB', 'MB'],
  pressure: ['bar', 'psi'],
  energy: ['kcal', 'kj'],
};

export const isCategory = (value: unknown): value is CategoryId =>
  typeof value === 'string' && (CATEGORY_IDS as readonly string[]).includes(value);

export const findUnit = (category: PhysicalCategory, id: string): PhysicalUnit | undefined =>
  UNITS[category].find((unit) => unit.id === id);

const toKelvin = (value: number, from: string) =>
  from === 'c' ? value + 273.15 : from === 'f' ? ((value - 32) * 5) / 9 + 273.15 : value;

const fromKelvin = (kelvin: number, to: string) =>
  to === 'c' ? kelvin - 273.15 : to === 'f' ? ((kelvin - 273.15) * 9) / 5 + 32 : kelvin;

/** Bajo el cero absoluto no hay temperatura posible. */
export const belowAbsoluteZero = (value: number, from: string) => toKelvin(value, from) < -1e-9;

/**
 * Convierte entre dos unidades de la misma categoría física.
 * Devuelve null si alguna unidad no existe o el resultado no es un número finito.
 */
export function convertPhysical(
  category: PhysicalCategory,
  value: number,
  from: string,
  to: string,
): number | null {
  const a = findUnit(category, from);
  const b = findUnit(category, to);
  if (!a || !b || !Number.isFinite(value)) return null;
  const result =
    category === 'temperature' ? fromKelvin(toKelvin(value, from), to) : (value * a.factor) / b.factor;
  // Redondeo a 12 cifras significativas: quita el ruido binario (0,30480000000000004 → 0,3048).
  return Number.isFinite(result) ? Number(result.toPrecision(12)) : null;
}
