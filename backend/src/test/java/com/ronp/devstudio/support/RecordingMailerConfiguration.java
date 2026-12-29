package com.ronp.devstudio.support;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Reemplaza el envío de correos por una lista en memoria (las pruebas leen los enlaces de ahí). */
@TestConfiguration(proxyBeanMethods = false)
public class RecordingMailerConfiguration {

    public static final class RecordingMailer implements AccountMailer {
        public final List<AccountMail> sent = new CopyOnWriteArrayList<>();

        @Override
        public void send(AccountMail mail) {
            sent.add(mail);
        }

        public AccountMail last() {
            return sent.getLast();
        }
    }

    @Bean
    @Primary
    RecordingMailer recordingMailer() {
        return new RecordingMailer();
    }
}
