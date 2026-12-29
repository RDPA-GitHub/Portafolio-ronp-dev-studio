package com.ronp.devstudio.modules.identity.infrastructure.adapter.out.mail;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer.AccountMail;
import org.springframework.web.util.HtmlUtils;

/** Correos de la cuenta en español e inglés: texto plano + HTML simple. */
public final class MailTemplates {

    public record Rendered(String subject, String text, String html) {}

    private MailTemplates() {}

    public static Rendered render(AccountMail mail, String publicUrl) {
        boolean en = "en".equals(mail.locale());
        String base = publicUrl.replaceAll("/+$", "") + (en ? "/en" : "");
        String name = mail.displayName();
        return switch (mail.kind()) {
            case VERIFY_EMAIL -> build(
                    en ? "Confirm your email · RONP Dev Studio" : "Confirma tu correo · RONP Dev Studio",
                    en ? "Hi " + name + "," : "Hola " + name + ",",
                    en ? "Confirm your email to start using the RONP Dev Studio apps. The link is valid for 24 hours."
                            : "Confirma tu correo para empezar a usar las aplicaciones de RONP Dev Studio. El enlace vale por 24 horas.",
                    en ? "Confirm email" : "Confirmar correo",
                    base + "/cuenta/verificar#token=" + mail.token(),
                    en ? "If you did not create this account, ignore this email."
                            : "Si no creaste esta cuenta, ignora este correo.");
            case RESET_PASSWORD -> build(
                    en ? "Reset your password · RONP Dev Studio" : "Restablece tu contraseña · RONP Dev Studio",
                    en ? "Hi " + name + "," : "Hola " + name + ",",
                    en ? "Someone asked to reset your password. The link is valid for 1 hour and can be used once."
                            : "Se pidió restablecer tu contraseña. El enlace vale por 1 hora y se usa una sola vez.",
                    en ? "Choose a new password" : "Elegir contraseña nueva",
                    base + "/cuenta/restablecer#token=" + mail.token(),
                    en ? "If it was not you, ignore this email: your password does not change."
                            : "Si no fuiste tú, ignora este correo: tu contraseña no cambia.");
            case ALREADY_REGISTERED -> build(
                    en ? "You already have an account · RONP Dev Studio" : "Ya tienes una cuenta · RONP Dev Studio",
                    en ? "Hi " + name + "," : "Hola " + name + ",",
                    en ? "Someone tried to sign up again with this email. You already have an account: sign in, or reset your password if you forgot it."
                            : "Alguien intentó registrarse otra vez con este correo. Ya tienes una cuenta: ingresa o restablece tu contraseña si la olvidaste.",
                    en ? "Sign in" : "Ingresar",
                    base + "/cuenta/ingresar",
                    en ? "If it was not you, you can ignore this email." : "Si no fuiste tú, puedes ignorar este correo.");
            case PASSWORD_CHANGED -> build(
                    en ? "Your password was changed · RONP Dev Studio" : "Tu contraseña cambió · RONP Dev Studio",
                    en ? "Hi " + name + "," : "Hola " + name + ",",
                    en ? "Your password was just changed and other open sessions were closed."
                            : "Tu contraseña acaba de cambiar y se cerraron las demás sesiones abiertas.",
                    en ? "Go to my account" : "Ir a mi cuenta",
                    base + "/cuenta",
                    en ? "If it was not you, reset your password right away." : "Si no fuiste tú, restablece tu contraseña de inmediato.");
        };
    }

    private static Rendered build(String subject, String greeting, String body, String action, String link, String footer) {
        String text = greeting + "\n\n" + body + "\n\n" + action + ": " + link + "\n\n" + footer + "\n\n— RONP Dev Studio\n";
        String html = """
                <!doctype html><html><body style="margin:0;padding:24px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#0b1b33">
                <table role="presentation" width="100%%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px">
                <tr><td><p style="margin:0 0 4px;font-size:13px;color:#4a5b75">RONP Dev Studio</p>
                <p style="font-size:16px">%s</p><p style="font-size:15px;line-height:1.5">%s</p>
                <p style="margin:24px 0"><a href="%s" style="background:#0a5fd8;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">%s</a></p>
                <p style="font-size:12px;color:#4a5b75;word-break:break-all">%s</p>
                <p style="font-size:13px;color:#4a5b75">%s</p></td></tr></table></body></html>
                """.formatted(HtmlUtils.htmlEscape(greeting), HtmlUtils.htmlEscape(body), HtmlUtils.htmlEscape(link),
                HtmlUtils.htmlEscape(action), HtmlUtils.htmlEscape(link), HtmlUtils.htmlEscape(footer));
        return new Rendered(subject, text, html);
    }
}
