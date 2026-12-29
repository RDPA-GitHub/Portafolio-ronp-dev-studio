package com.ronp.devstudio.shared.security;

import com.ronp.devstudio.shared.exceptions.ProblemDetails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Seguridad inicial: <b>todo cerrado salvo una lista explícita de rutas públicas</b>.
 *
 * <ul>
 *   <li>Lectura pública: solo los endpoints enumerados aquí (cada módulo nuevo se añade a mano).</li>
 *   <li>Escritura anónima: solo {@link PublicEndpoints#ANONYMOUS_WRITE} (contador de visitas), sin CSRF.</li>
 *   <li>{@code /api/v1/admin/**}: requiere autenticación. No hay usuarios todavía, así que hoy
 *       siempre responde 401. La autenticación por sesión + CSRF llega con el módulo identity.</li>
 *   <li>Cualquier otra ruta: denegada (evita exponer por accidente endpoints futuros).</li>
 *   <li>Sin formulario de login, HTTP Basic ni usuario generado al arrancar.</li>
 * </ul>
 */
@Configuration
public class SecurityConfiguration {

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, @Value("${springdoc.api-docs.enabled:false}") boolean openApiEnabled)
            throws Exception {
        http.authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.GET, PublicEndpoints.READ_ONLY).permitAll();
                    auth.requestMatchers(HttpMethod.POST, PublicEndpoints.ANONYMOUS_WRITE).permitAll();
                    auth.requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/liveness",
                                    "/actuator/health/readiness")
                            .permitAll();
                    if (openApiEnabled) {
                        auth.requestMatchers(HttpMethod.GET, "/v3/api-docs", "/v3/api-docs/**").permitAll();
                    }
                    auth.requestMatchers("/error").permitAll();
                    auth.requestMatchers("/api/v1/admin/**").authenticated();
                    auth.anyRequest().denyAll();
                })
                // Patrón SPA del mismo origen: token en cookie XSRF-TOKEN, devuelto en la cabecera X-XSRF-TOKEN.
                .csrf(csrf -> csrf.spa().ignoringRequestMatchers(PublicEndpoints.ANONYMOUS_WRITE))
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, e) -> ProblemDetails.write(
                                request, response, HttpStatus.UNAUTHORIZED, "unauthorized", "Autenticación requerida"))
                        .accessDeniedHandler((request, response, e) -> ProblemDetails.write(
                                request, response, HttpStatus.FORBIDDEN, "forbidden", "Acceso denegado")))
                .headers(headers -> headers
                        // La API solo devuelve JSON: nada que cargar ni incrustar.
                        .contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                        .referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER))
                        .frameOptions(frame -> frame.deny()));
        return http.build();
    }

    /**
     * Sin usuarios hasta que exista el módulo identity. Declarar este bean evita que Spring Boot
     * cree un usuario con contraseña generada y la escriba en el log.
     */
    @Bean
    UserDetailsService noUsers() {
        return new InMemoryUserDetailsManager();
    }
}
