/**
 * Módulo <b>rates</b>: tasas de cambio para el conversor. El backend consulta fuentes abiertas
 * (open.er-api.com para ~160 monedas y mindicador.cl para CLP, UF y UTM), valida las cifras y las
 * guarda en memoria una hora. El navegador del usuario nunca llama a terceros. Si una fuente falla
 * se sirve la última copia, marcada como desactualizada.
 */
package com.ronp.devstudio.modules.rates;
