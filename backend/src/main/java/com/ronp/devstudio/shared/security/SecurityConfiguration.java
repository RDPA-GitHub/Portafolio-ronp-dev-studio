package com.ronp.devstudio.shared.security;

import com.ronp.devstudio.shared.exceptions.ProblemDetails;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Seguridad: <b>todo cerrado salvo listas explícitas</b> ({@link PublicEndpoints}).
 *
 * <ul>
 *   <li>Lectura pública: solo {@link PublicEndpoints#READ_ONLY}.</li>
 *   <li>Escritura anónima sin CSRF: solo {@link PublicEndpoints#ANONYMOUS_WRITE} (contador de visitas).</li>
 *   <li>Flujos de cuenta ({@link PublicEndpoints#ACCOUNT_FLOWS}): públicos, con CSRF.</li>
 *   <li>Cuenta, proyectos de las aplicaciones y tasas ({@link PublicEndpoints#AUTHENTICATED}): sesión iniciada.</li>
 *   <li>{@code /api/v1/admin/**}: solo el dueño. Cualquier otra ruta: denegada.</li>
 *   <li>Sesión de servidor (cookie HttpOnly, SameSite=Strict) creada solo al iniciar sesión (ADR-0006).
 *       Sin formulario de login de Spring, HTTP Basic ni usuario generado.</li>
 * </ul>
 */
@Configuration
public class SecurityConfiguration {

    /** Token CSRF en la cookie XSRF-TOKEN (legible por la SPA), devuelto en la cabecera X-XSRF-TOKEN. */
    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        return CookieCsrfTokenRepository.withHttpOnlyFalse();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    SecurityFilterChain apiSecurity(
            HttpSecurity http,
            CsrfTokenRepository csrfTokenRepository,
            SecurityContextRepository securityContextRepository,
            ObjectProvider<SessionPrincipalValidator> principalValidator,
            @Value("${springdoc.api-docs.enabled:false}") boolean openApiEnabled)
            throws Exception {
        http.authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.GET, PublicEndpoints.READ_ONLY).permitAll();
                    auth.requestMatchers(HttpMethod.POST, PublicEndpoints.ANONYMOUS_WRITE).permitAll();
                    auth.requestMatchers(HttpMethod.POST, PublicEndpoints.ACCOUNT_FLOWS).permitAll();
                    auth.requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/liveness",
                                    "/actuator/health/readiness")
                            .permitAll();
                    if (openApiEnabled) {
                        auth.requestMatchers(HttpMethod.GET, "/v3/api-docs", "/v3/api-docs/**").permitAll();
                    }
                    auth.requestMatchers("/error").permitAll();
                    auth.requestMatchers("/api/v1/admin/**").hasRole(AuthenticatedUser.OWNER);
                    auth.requestMatchers(PublicEndpoints.AUTHENTICATED).authenticated();
                    auth.anyRequest().denyAll();
                })
                .csrf(csrf -> csrf.spa()
                        .csrfTokenRepository(csrfTokenRepository)
                        .ignoringRequestMatchers(PublicEndpoints.ANONYMOUS_WRITE))
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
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
        principalValidator.ifAvailable(validator ->
                http.addFilterAfter(new SessionValidationFilter(validator), SecurityContextHolderFilter.class));
        return http.build();
    }

    /**
     * Las cuentas viven en el módulo identity (no se usa UserDetailsService). Declarar este bean evita
     * que Spring Boot cree un usuario con contraseña generada y la escriba en el log.
     */
    @Bean
    UserDetailsService noUsers() {
        return new InMemoryUserDetailsManager();
    }
}
