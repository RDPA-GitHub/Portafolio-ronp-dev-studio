package com.ronp.devstudio.modules.settings.application.port.out;

import com.ronp.devstudio.modules.settings.domain.model.PublicSettings;

/**
 * Puerto de salida: de dónde se obtiene la configuración pública.
 *
 * <p>Hoy la implementa un adaptador que lee la configuración externalizada; en P012 la
 * implementará el adaptador de persistencia (tabla {@code site_setting}) sin tocar el caso de uso.
 */
public interface PublicSettingsSource {

    PublicSettings load();
}
