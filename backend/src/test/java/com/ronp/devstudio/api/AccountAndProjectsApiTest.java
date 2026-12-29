package com.ronp.devstudio.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer.Kind;
import com.ronp.devstudio.support.RecordingMailerConfiguration;
import com.ronp.devstudio.support.RecordingMailerConfiguration.RecordingMailer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

/**
 * Cuentas y proyectos de punta a punta contra PostgreSQL (base de pruebas): registro con correo,
 * verificación, sesión, aislamiento entre usuarios, versiones, cambio de contraseña y eliminación.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(RecordingMailerConfiguration.class)
class AccountAndProjectsApiTest {

    private static final String PASSWORD = "caballo-bateria-grapa";

    @Autowired
    MockMvc mvc;

    @Autowired
    RecordingMailer mailer;

    @Autowired
    JdbcClient jdbc;

    private final JsonMapper json = new JsonMapper();

    @BeforeEach
    void clean() {
        jdbc.sql("truncate user_account cascade").update();
        mailer.sent.clear();
    }

    private MockHttpSession signUp(String email) throws Exception {
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(java.util.Map.of(
                                "email", email, "displayName", "Persona", "password", PASSWORD, "locale", "es"))))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("check-email"));
        assertThat(mailer.last().kind()).isEqualTo(Kind.VERIFY_EMAIL);
        MockHttpSession session = new MockHttpSession();
        mvc.perform(post("/api/v1/auth/verify").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + mailer.last().token() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.email").value(email));
        return session;
    }

    private String createProject(MockHttpSession session, String name) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/apps/flowDiagram/projects").session(session).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\",\"content\":{\"nodes\":[1,2],\"edges\":[]}}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.version").value(1))
                .andReturn();
        return json.readTree(result.getResponse().getContentAsString()).path("id").asString();
    }

    @Test
    void sesionAnonimaYRutasPrivadasQuePidenSesion() throws Exception {
        mvc.perform(get("/api/v1/auth/session"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(false));
        // La cookie XSRF-TOKEN se verifica contra el servidor real (MockMvc no refleja la escritura diferida).
        mvc.perform(get("/api/v1/apps/flowDiagram/projects")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/account")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/rates")).andExpect(status().isUnauthorized());
        // Sin token CSRF ni siquiera se intenta el ingreso.
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"a@b.cl\",\"password\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void registroVerificacionIngresoYSalida() throws Exception {
        MockHttpSession first = signUp("persona@ejemplo.cl");
        mvc.perform(get("/api/v1/auth/session").session(first))
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andExpect(jsonPath("$.user.plan").value("free"));
        mvc.perform(post("/api/v1/auth/logout").session(first).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/account").session(first)).andExpect(status().isUnauthorized());

        mvc.perform(post("/api/v1/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"persona@ejemplo.cl\",\"password\":\"incorrecta-1234\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("invalid-credentials"));
        MockHttpSession second = new MockHttpSession();
        mvc.perform(post("/api/v1/auth/login").session(second).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"Persona@Ejemplo.cl\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.displayName").value("Persona"));
        mvc.perform(patch("/api/v1/account").session(second).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Persona Nueva\",\"locale\":\"en\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.locale").value("en"));
        // Un correo ya registrado no se revela: misma respuesta, aviso al titular.
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"persona@ejemplo.cl\",\"displayName\":\"X\",\"password\":\"" + PASSWORD
                                + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(mailer.last().kind()).isEqualTo(Kind.ALREADY_REGISTERED);
    }

    @Test
    void cadaUsuarioVeSoloSusProyectosYLasVersionesEvitanPisarCambios() throws Exception {
        MockHttpSession ana = signUp("ana@ejemplo.cl");
        MockHttpSession beto = signUp("beto@ejemplo.cl");
        String id = createProject(ana, "Compras");

        mvc.perform(get("/api/v1/apps/flowDiagram/projects").session(ana))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Compras"));
        mvc.perform(get("/api/v1/apps/flowDiagram/projects").session(beto)).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/v1/apps/flowDiagram/projects/" + id).session(beto)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/apps/flowDiagram/projects/" + id).session(beto).with(csrf()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/apps/markdownPdf/projects").session(ana)).andExpect(jsonPath("$", hasSize(0)));

        mvc.perform(get("/api/v1/apps/flowDiagram/projects/" + id).session(ana))
                .andExpect(jsonPath("$.content.nodes", hasSize(2)));
        String update = "{\"name\":\"Compras v2\",\"version\":1,\"content\":{\"nodes\":[],\"edges\":[]}}";
        mvc.perform(put("/api/v1/apps/flowDiagram/projects/" + id).session(ana).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));
        mvc.perform(put("/api/v1/apps/flowDiagram/projects/" + id).session(ana).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("version-conflict"));

        mvc.perform(post("/api/v1/apps/flowDiagram/projects").session(ana).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\",\"content\":[1,2]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("invalid-content"));
        mvc.perform(get("/api/v1/apps/no-existe/projects").session(ana)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/apps/flowDiagram/projects/" + id).session(ana).with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void cambiarLaContrasenaCierraLasOtrasSesionesYEliminarBorraTodo() throws Exception {
        MockHttpSession phone = signUp("persona@ejemplo.cl");
        MockHttpSession laptop = new MockHttpSession();
        mvc.perform(post("/api/v1/auth/login").session(laptop).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"persona@ejemplo.cl\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk());
        createProject(laptop, "Mi diagrama");

        mvc.perform(post("/api/v1/account/password").session(laptop).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"nueva-clave-segura\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/account").session(laptop)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/account").session(phone)).andExpect(status().isUnauthorized());

        mvc.perform(delete("/api/v1/account").session(laptop).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"mala-clave-123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("wrong-password"));
        mvc.perform(delete("/api/v1/account").session(laptop).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"nueva-clave-segura\"}"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.sql("select count(*) from app_project").query(Long.class).single()).isZero();
        assertThat(jdbc.sql("select count(*) from user_account").query(Long.class).single()).isZero();
    }

    @Test
    void recuperacionDeContrasenaConEnlaceDeUnSoloUso() throws Exception {
        signUp("persona@ejemplo.cl");
        mvc.perform(post("/api/v1/auth/password/forgot").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"persona@ejemplo.cl\"}"))
                .andExpect(status().isAccepted());
        String token = mailer.last().token();
        mvc.perform(post("/api/v1/auth/password/forgot").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nadie@ejemplo.cl\"}"))
                .andExpect(status().isAccepted());
        String body = "{\"token\":\"" + token + "\",\"password\":\"nueva-clave-segura\"}";
        mvc.perform(post("/api/v1/auth/password/reset").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(post("/api/v1/auth/password/reset").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("invalid-token"));
        assertThat(jdbc.sql("select password_hash from user_account").query(String.class).single()).startsWith("$argon2id$");
    }
}
