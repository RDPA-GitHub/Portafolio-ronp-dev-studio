package com.ronp.devstudio.modules.visits.infrastructure.adapter.in.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** DTO de entrada de {@code POST /api/v1/visits}. No lleva ningún dato del visitante. */
public record VisitRequest(
        @NotBlank @Size(max = 24) String section, boolean newVisitorToday, boolean newSectionVisitorToday) {}
