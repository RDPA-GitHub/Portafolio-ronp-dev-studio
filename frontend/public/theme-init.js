// Se ejecuta de forma síncrona en <head>, antes del primer pintado. Sin dependencias.
(function () {
  try {
    var pref = localStorage.getItem('rds-theme');
    if (pref === 'light' || pref === 'dark') document.documentElement.dataset.theme = pref;
  } catch {
    /* almacenamiento no disponible (modo privado): se usa el tema del sistema */
  }
  if (/^\/en(\/|$)/.test(location.pathname)) document.documentElement.lang = 'en';
})();
