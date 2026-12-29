/**
 * Módulo <b>visits</b>: contador público de visitas del sitio, total y por sección.
 *
 * <p>Privacidad por diseño: solo se guardan cifras agregadas (vistas y visitantes por día y por
 * sección). Nunca IP, cookies, identificadores ni agentes de usuario. El visitante «nuevo del día»
 * lo decide su propio navegador (una marca local con la fecha) y se envía como un booleano.
 *
 * <ul>
 *   <li>{@code domain}: secciones, contadores y el libro de visitas inmutable ({@code VisitLedger}).</li>
 *   <li>{@code application}: registrar una visita y obtener el resumen; puerto de salida del almacén.</li>
 *   <li>{@code infrastructure}: HTTP (con filtro de bots y límite por origen, solo en memoria) y
 *       almacén en archivo con escritura atómica.</li>
 * </ul>
 */
package com.ronp.devstudio.modules.visits;
