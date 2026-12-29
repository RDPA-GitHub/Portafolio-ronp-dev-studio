package com.ronp.devstudio.api;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Contrato del contador de visitas: público, sin CSRF (anónimo, sin sesión), con filtros. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext
class VisitApiTest {

    private static final String BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Safari/605.1.15";

    @Autowired
    MockMvc mvc;

    private static MockHttpServletRequestBuilder visit(String json, String userAgent) {
        return post("/api/v1/visits")
                .contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.USER_AGENT, userAgent)
                .content(json);
    }

    @Test
    void registraVisitasYElResumenLasRefleja() throws Exception {
        mvc.perform(visit("{\"section\":\"apps\",\"newVisitorToday\":true,\"newSectionVisitorToday\":true}", BROWSER))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Cache-Control", containsString("no-store")));
        mvc.perform(visit("{\"section\":\"apps\",\"newVisitorToday\":false,\"newSectionVisitorToday\":false}", BROWSER))
                .andExpect(status().isNoContent());
        mvc.perform(visit("{\"section\":\"home\",\"newVisitorToday\":true,\"newSectionVisitorToday\":true}", "Googlebot/2.1"))
                .andExpect(status().isNoContent()); // un bot no cuenta, pero no se le avisa

        mvc.perform(get("/api/v1/visits/summary"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-cache")))
                .andExpect(jsonPath("$.views").value(2))
                .andExpect(jsonPath("$.visitors").value(1))
                .andExpect(jsonPath("$.today.views").value(2))
                .andExpect(jsonPath("$.sections[0].key").value("apps"))
                .andExpect(jsonPath("$.sections[0].views").value(2))
                .andExpect(jsonPath("$.sections[0].visitors").value(1))
                .andExpect(jsonPath("$.days.length()").value(14))
                .andExpect(jsonPath("$.days[13].views").value(2));
    }

    @Test
    void validaLaEntrada() throws Exception {
        mvc.perform(visit("{\"section\":\"no-existe\",\"newVisitorToday\":true}", BROWSER))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        mvc.perform(visit("{\"section\":\"\"}", BROWSER)).andExpect(status().isBadRequest());
        mvc.perform(visit("no es json", BROWSER)).andExpect(status().isBadRequest());
    }

    @Test
    void soloEsteEndpointQuedaSinCsrfYSoloConPost() throws Exception {
        mvc.perform(post("/api/v1/visits/summary").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/visits")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/settings/public").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }
}
