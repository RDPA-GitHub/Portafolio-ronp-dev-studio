package com.ronp.devstudio.modules.identity.infrastructure.configuration;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer;
import com.ronp.devstudio.modules.identity.application.port.out.PasswordHasher;
import com.ronp.devstudio.modules.identity.application.usecase.AccountService;
import com.ronp.devstudio.modules.identity.application.usecase.IdentitySettings;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountSessionValidator;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AuthThrottle;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.SessionSupport;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.out.mail.OutboxAccountMailer;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.out.mail.SmtpAccountMailer;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.out.persistence.JdbcAccountTokenRepository;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.out.persistence.JdbcUserAccountRepository;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.out.security.Argon2PasswordHasher;
import java.time.Clock;
import java.util.HashSet;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.transaction.support.TransactionTemplate;

/** Ensambla el módulo identity: el dominio y la aplicación no conocen Spring; se conectan aquí. */
@Configuration(proxyBeanMethods = false)
public class IdentityModuleConfiguration {

    private static final Logger log = LoggerFactory.getLogger(IdentityModuleConfiguration.class);

    @Bean
    Clock identityClock() {
        return Clock.systemUTC();
    }

    @Bean
    PasswordHasher passwordHasher() {
        return new Argon2PasswordHasher();
    }

    @Bean
    AccountMailer accountMailer(
            ObjectProvider<JavaMailSender> smtp,
            IdentityProperties properties,
            @Qualifier("identityClock") Clock clock,
            Environment environment) {
        JavaMailSender sender = smtp.getIfAvailable();
        if (sender != null) {
            return new SmtpAccountMailer(sender, properties.mail().from(), properties.publicUrl());
        }
        if (environment.acceptsProfiles(Profiles.of("prod"))) {
            log.warn("SMTP sin configurar (spring.mail.host): los correos de cuenta quedan en la bandeja local");
        }
        return new OutboxAccountMailer(properties.mail().outbox(), properties.publicUrl(), clock);
    }

    @Bean
    AccountService accountService(
            JdbcClient jdbc,
            TransactionTemplate tx,
            PasswordHasher hasher,
            AccountMailer mailer,
            @Qualifier("identityClock") Clock clock,
            IdentityProperties p) {
        IdentitySettings settings = new IdentitySettings(
                new HashSet<>(p.ownerEmails()), p.verifyTtl(), p.resetTtl(), p.maxFailedLogins(), p.lockDuration());
        return new AccountService(new JdbcUserAccountRepository(jdbc), new JdbcAccountTokenRepository(jdbc, tx), hasher,
                mailer, clock, settings);
    }

    @Bean
    SessionSupport sessionSupport(SecurityContextRepository contextRepository, CsrfTokenRepository csrfRepository) {
        return new SessionSupport(contextRepository, csrfRepository);
    }

    @Bean
    AuthThrottle authThrottle(@Qualifier("identityClock") Clock clock, IdentityProperties p) {
        return new AuthThrottle(clock, p.throttle().loginPerWindow(), p.throttle().mailPerWindow(), p.throttle().window());
    }

    @Bean
    AccountSessionValidator accountSessionValidator(AccountService accounts) {
        return new AccountSessionValidator(accounts);
    }

    /** Al arrancar: rol de dueño para los correos configurados y limpieza de tokens vencidos. */
    @Bean
    ApplicationRunner identityStartup(AccountService accounts) {
        return args -> {
            int promoted = accounts.promoteConfiguredOwners();
            int purged = accounts.purgeExpiredTokens();
            if (promoted > 0 || purged > 0) {
                log.info("Cuentas: {} promovidas a dueño, {} tokens vencidos eliminados", promoted, purged);
            }
        };
    }
}
