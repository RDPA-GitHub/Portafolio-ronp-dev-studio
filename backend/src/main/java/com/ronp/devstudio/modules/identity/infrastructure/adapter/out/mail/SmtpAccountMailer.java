package com.ronp.devstudio.modules.identity.infrastructure.adapter.out.mail;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer;
import jakarta.mail.internet.MimeMessage;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;

/** Envío por SMTP (spring.mail.*). Un fallo se registra sin datos personales y no interrumpe el flujo. */
public class SmtpAccountMailer implements AccountMailer {

    private static final Logger log = LoggerFactory.getLogger(SmtpAccountMailer.class);

    private final JavaMailSender sender;
    private final String from;
    private final String publicUrl;

    public SmtpAccountMailer(JavaMailSender sender, String from, String publicUrl) {
        this.sender = sender;
        this.from = from;
        this.publicUrl = publicUrl;
    }

    @Override
    public void send(AccountMail mail) {
        MailTemplates.Rendered r = MailTemplates.render(mail, publicUrl);
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(mail.to());
            helper.setSubject(r.subject());
            helper.setText(r.text(), r.html());
            sender.send(message);
        } catch (Exception e) {
            log.error("No se pudo enviar el correo {} (dominio {}): {}", mail.kind(),
                    mail.to().substring(mail.to().indexOf('@') + 1), e.getMessage());
        }
    }
}
