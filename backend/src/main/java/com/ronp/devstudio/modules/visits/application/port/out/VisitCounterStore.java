package com.ronp.devstudio.modules.visits.application.port.out;

import com.ronp.devstudio.modules.visits.domain.model.VisitEvent;
import com.ronp.devstudio.modules.visits.domain.model.VisitLedger;

/** Puerto de salida: dónde viven los contadores (hoy un archivo del servidor). */
public interface VisitCounterStore {

    void record(VisitEvent event);

    VisitLedger ledger();
}
