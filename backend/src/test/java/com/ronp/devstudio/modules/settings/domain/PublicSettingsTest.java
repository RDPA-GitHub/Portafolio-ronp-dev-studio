package com.ronp.devstudio.modules.settings.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ronp.devstudio.modules.settings.domain.exception.InvalidSettingsException;
import com.ronp.devstudio.modules.settings.domain.model.PublicSettings;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class PublicSettingsTest {

    @Test
    void aceptaUnaConfiguracionValidaYCopiaLaListaDeIdiomas() {
        List<String> locales = new ArrayList<>(List.of("es", "en"));
        PublicSettings settings = new PublicSettings("Sitio", "Eslogan", "es", locales);
        locales.add("fr");
        assertThat(settings.supportedLocales()).containsExactly("es", "en");
    }

    @Test
    void rechazaUnIdiomaPredeterminadoQueNoEstaDisponible() {
        assertThatThrownBy(() -> new PublicSettings("Sitio", "Eslogan", "fr", List.of("es", "en")))
                .isInstanceOf(InvalidSettingsException.class);
    }

    @Test
    void rechazaCodigosDeIdiomaInvalidos() {
        assertThatThrownBy(() -> new PublicSettings("Sitio", "Eslogan", "es", List.of("es", "EN-us")))
                .isInstanceOf(InvalidSettingsException.class);
    }

    @Test
    void rechazaNombreVacio() {
        assertThatThrownBy(() -> new PublicSettings(" ", "Eslogan", "es", List.of("es")))
                .isInstanceOf(InvalidSettingsException.class);
    }
}
