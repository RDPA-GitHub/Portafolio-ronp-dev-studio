package com.ronp.devstudio.modules.settings.infrastructure.configuration;

import com.ronp.devstudio.modules.settings.application.port.out.PublicSettingsSource;
import com.ronp.devstudio.modules.settings.application.usecase.GetPublicSettings;
import com.ronp.devstudio.modules.settings.infrastructure.adapter.out.config.ConfigurationPublicSettingsSource;
import com.ronp.devstudio.modules.settings.infrastructure.adapter.out.config.SiteProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Ensambla el módulo: el dominio y la aplicación no conocen Spring; se conectan aquí. */
@Configuration(proxyBeanMethods = false)
public class SettingsModuleConfiguration {

    @Bean
    PublicSettingsSource publicSettingsSource(SiteProperties properties) {
        return new ConfigurationPublicSettingsSource(properties);
    }

    @Bean
    GetPublicSettings getPublicSettings(PublicSettingsSource source) {
        return new GetPublicSettings(source);
    }
}
