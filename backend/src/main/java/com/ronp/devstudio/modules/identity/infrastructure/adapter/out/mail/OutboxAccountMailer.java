package com.ronp.devstudio.modules.identity.infrastructure.adapter.out.mail;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.Clock;
import java.time.format.DateTimeFormatter;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Sin SMTP configurado: guarda cada correo como archivo .txt en una bandeja local (permisos 600).
 * Sirve para desarrollo y pruebas; en producción hay que configurar spring.mail.* (aviso al arrancar).
 */
public class OutboxAccountMailer implements AccountMailer {

    private static final Logger log = LoggerFactory.getLogger(OutboxAccountMailer.class);
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");

    private final Path outbox;
    private final String publicUrl;
    private final Clock clock;

    public OutboxAccountMailer(Path outbox, String publicUrl, Clock clock) {
        this.outbox = outbox;
        this.publicUrl = publicUrl;
        this.clock = clock;
    }

    @Override
    public void send(AccountMail mail) {
        MailTemplates.Rendered r = MailTemplates.render(mail, publicUrl);
        try {
            Files.createDirectories(outbox);
            String name = STAMP.format(clock.instant().atZone(clock.getZone())) + "-" + mail.kind().name().toLowerCase()
                    + "-" + UUID.randomUUID().toString().substring(0, 8) + ".txt";
            Path file = outbox.resolve(name);
            Files.writeString(file, "Para: " + mail.to() + "\nAsunto: " + r.subject() + "\n\n" + r.text(),
                    StandardCharsets.UTF_8);
            try {
                Files.setPosixFilePermissions(file, PosixFilePermissions.fromString("rw-------"));
            } catch (UnsupportedOperationException ignored) {
                // Sistemas sin permisos POSIX.
            }
            log.info("Correo {} guardado en la bandeja local ({})", mail.kind(), name);
        } catch (IOException e) {
            log.error("No se pudo guardar el correo {} en la bandeja local: {}", mail.kind(), e.getMessage());
        }
    }
}
