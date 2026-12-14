/**
 * Módulo <b>settings</b>: configuración pública del sitio (marca, idiomas).
 *
 * <p>Es el primer módulo y sirve de plantilla de la arquitectura hexagonal:
 * <ul>
 *   <li>{@code domain}: modelo y reglas, Java puro.</li>
 *   <li>{@code application}: casos de uso y puertos de salida ({@code port.out}); sin Spring.</li>
 *   <li>{@code infrastructure}: adaptadores (web de entrada; configuración de salida, que en P012
 *       se sustituye por persistencia) y el ensamblado de beans.</li>
 * </ul>
 */
package com.ronp.devstudio.modules.settings;
