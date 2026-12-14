package com.ronp.devstudio.modules.settings.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.ronp.devstudio.modules.settings.application.port.out.PublicSettingsSource;
import com.ronp.devstudio.modules.settings.application.usecase.GetPublicSettings;
import com.ronp.devstudio.modules.settings.domain.model.PublicSettings;
import java.util.List;
import org.junit.jupiter.api.Test;

class GetPublicSettingsTest {

    @Test
    void devuelveLaConfiguracionDelPuertoDeSalida() {
        PublicSettingsSource source = mock(PublicSettingsSource.class);
        PublicSettings expected = new PublicSettings("Sitio", "Eslogan", "es", List.of("es", "en"));
        when(source.load()).thenReturn(expected);

        assertThat(new GetPublicSettings(source).execute()).isSameAs(expected);
        verify(source).load();
    }
}
