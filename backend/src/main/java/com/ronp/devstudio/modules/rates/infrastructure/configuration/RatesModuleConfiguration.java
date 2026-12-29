package com.ronp.devstudio.modules.rates.infrastructure.configuration;

import com.ronp.devstudio.modules.rates.application.port.out.RatesProvider;
import com.ronp.devstudio.modules.rates.application.usecase.GetRates;
import com.ronp.devstudio.modules.rates.infrastructure.adapter.out.http.JsonHttp;
import com.ronp.devstudio.modules.rates.infrastructure.adapter.out.http.MindicadorProvider;
import com.ronp.devstudio.modules.rates.infrastructure.adapter.out.http.OpenErApiProvider;
import java.time.Clock;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.json.JsonMapper;

@Configuration(proxyBeanMethods = false)
public class RatesModuleConfiguration {

    /** Orden: base global primero; mindicador después (sus CLP/CLF/UTM reemplazan a los de la base). */
    @Bean
    GetRates getRates(RatesProperties p, JsonMapper mapper) {
        List<RatesProvider> providers = p.enabled()
                ? List.of(new OpenErApiProvider(new JsonHttp(mapper, p.timeout())),
                        new MindicadorProvider(new JsonHttp(mapper, p.timeout())))
                : List.of();
        return new GetRates(providers, Clock.systemUTC(), p.ttl(), p.retryAfter());
    }
}
