package com.ronp.devstudio.modules.visits.application.usecase;

import com.ronp.devstudio.modules.visits.application.port.out.VisitCounterStore;
import com.ronp.devstudio.modules.visits.domain.model.Section;
import com.ronp.devstudio.modules.visits.domain.model.VisitEvent;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Objects;
import java.util.Optional;

/** Caso de uso: registrar una vista de página. El día lo fija el reloj del servidor (su zona horaria). */
public class RecordVisit {

    private final VisitCounterStore store;
    private final Clock clock;

    public RecordVisit(VisitCounterStore store, Clock clock) {
        this.store = Objects.requireNonNull(store);
        this.clock = Objects.requireNonNull(clock);
    }

    /** Devuelve la sección registrada, o vacío si la clave no corresponde a ninguna sección. */
    public Optional<Section> execute(String sectionKey, boolean newVisitorToday, boolean newSectionVisitorToday) {
        Optional<Section> section = Section.fromKey(sectionKey);
        section.ifPresent(s -> store.record(
                new VisitEvent(s, LocalDate.now(clock), newVisitorToday, newSectionVisitorToday)));
        return section;
    }
}
