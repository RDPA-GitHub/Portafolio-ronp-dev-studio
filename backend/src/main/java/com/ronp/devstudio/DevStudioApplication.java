package com.ronp.devstudio;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Punto de entrada de la API de RONP Dev Studio.
 *
 * <p>Monolito modular: cada carpeta de {@code modules} es un contexto con capas
 * {@code domain → application → infrastructure}; {@code shared} contiene solo
 * piezas transversales (seguridad, errores, observabilidad).
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class DevStudioApplication {

    public static void main(String[] args) {
        SpringApplication.run(DevStudioApplication.class, args);
    }
}
