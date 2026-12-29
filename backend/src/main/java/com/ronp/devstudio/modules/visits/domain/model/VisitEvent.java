package com.ronp.devstudio.modules.visits.domain.model;

import java.time.LocalDate;
import java.util.Objects;

/**
 * Una vista de página.
 *
 * @param newVisitorToday el navegador no había visitado el sitio hoy
 * @param newSectionVisitorToday el navegador no había visitado esta sección hoy
 */
public record VisitEvent(Section section, LocalDate day, boolean newVisitorToday, boolean newSectionVisitorToday) {

    public VisitEvent {
        Objects.requireNonNull(section, "section");
        Objects.requireNonNull(day, "day");
        // Quien es nuevo en el sitio hoy también lo es en la sección.
        newSectionVisitorToday = newSectionVisitorToday || newVisitorToday;
    }
}
