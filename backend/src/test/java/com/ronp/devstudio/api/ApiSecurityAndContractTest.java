package com.ronp.devstudio.api;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Pruebas de integración de la inicialización: contexto completo + MockMvc.
 * Verifican el contrato público mínimo y que la seguridad sea restrictiva por defecto.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiSecurityAndContractTest {

    private static final String UUID_PATTERN = "[0-9a-f-]{36}";

    @Autowired
    MockMvc mvc;

    @Test
    void configuracionPublicaResponde200ConContratoYCache() throws Exception {
        mvc.perform(get("/api/v1/settings/public"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.siteName").value("RONP Dev Studio"))
                .andExpect(jsonPath("$.slogan").value("Engineering ideas. Building solutions."))
                .andExpect(jsonPath("$.defaultLocale").value("es"))
                .andExpect(jsonPath("$.supportedLocales[0]").value("es"))
                .andExpect(jsonPath("$.supportedLocales[1]").value("en"))
                .andExpect(header().string("Cache-Control", containsString("max-age=300")))
                .andExpect(header().string("X-Request-Id", matchesPattern(UUID_PATTERN)));
    }

    @Test
    void healthCheckMinimoSinDetalles() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist())
                .andExpect(jsonPath("$.details").doesNotExist());
        mvc.perform(get("/actuator/health/liveness")).andExpect(status().isOk());
        mvc.perform(get("/actuator/health/readiness")).andExpect(status().isOk());
    }

    @Test
    void endpointsSensiblesDeActuatorNoEstanDisponibles() throws Exception {
        for (String path : new String[] {"/actuator/env", "/actuator/beans", "/actuator/configprops", "/actuator"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void apiAdministrativaExigeAutenticacionConProblemDetails() throws Exception {
        mvc.perform(get("/api/v1/admin/projects"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.type").value("urn:problem-type:ronp-dev-studio:unauthorized"))
                .andExpect(jsonPath("$.requestId").exists());
    }

    @Test
    void rutasNoDeclaradasQuedanDenegadas() throws Exception {
        mvc.perform(get("/api/v1/no-existe")).andExpect(status().isUnauthorized());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isUnauthorized()); // OpenAPI solo en dev
    }

    @Test
    void escriturasSinTokenCsrfSonRechazadas() throws Exception {
        mvc.perform(post("/api/v1/settings/public").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.type").value("urn:problem-type:ronp-dev-studio:forbidden"));
    }

    @Test
    void respetaUnRequestIdEntranteValidoYReemplazaUnoInseguro() throws Exception {
        mvc.perform(get("/api/v1/settings/public").header("X-Request-Id", "cliente-1234abcd"))
                .andExpect(header().string("X-Request-Id", "cliente-1234abcd"));
        mvc.perform(get("/api/v1/settings/public").header("X-Request-Id", "malo\r\ninyectado"))
                .andExpect(header().string("X-Request-Id", matchesPattern(UUID_PATTERN)));
    }

    @Test
    void cabecerasDeSeguridadPresentes() throws Exception {
        mvc.perform(get("/api/v1/settings/public"))
                .andExpect(header().string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"));
    }
}
