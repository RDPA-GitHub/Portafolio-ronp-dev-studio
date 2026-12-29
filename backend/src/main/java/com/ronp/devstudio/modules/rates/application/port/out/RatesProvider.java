package com.ronp.devstudio.modules.rates.application.port.out;

import com.ronp.devstudio.modules.rates.domain.model.SourceRates;

/** Una fuente externa de tasas. Lanza una excepción si no responde o responde mal. */
public interface RatesProvider {

    SourceRates fetch() throws Exception;
}
