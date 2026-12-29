package com.ronp.devstudio.modules.visits.infrastructure.configuration;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.nio.file.Path;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Propiedades {@code devstudio.visits.*}.
 *
 * @param file archivo de contadores (fuera del repositorio; en producción, bajo /var/lib)
 * @param zone zona horaria que define «hoy»
 * @param flushInterval cada cuánto se escribe el archivo si hubo cambios
 * @param retainDays días con detalle diario que se conservan
 * @param summaryDays días de la serie que entrega el resumen
 * @param maxPerOrigin visitas que un mismo origen puede registrar por ventana
 * @param originWindow duración de esa ventana
 */
@Validated
@ConfigurationProperties(prefix = "devstudio.visits")
public record VisitsProperties(
        @NotNull Path file,
        @NotBlank String zone,
        @NotNull Duration flushInterval,
        @Min(1) @Max(400) int retainDays,
        @Min(1) @Max(90) int summaryDays,
        @Min(1) int maxPerOrigin,
        @NotNull Duration originWindow) {}
