package com.ronp.devstudio.modules.visits.domain.model;

import java.time.LocalDate;
import java.util.Objects;

public record DailyCount(LocalDate day, Counts counts) {

    public DailyCount {
        Objects.requireNonNull(day, "day");
        Objects.requireNonNull(counts, "counts");
    }
}
