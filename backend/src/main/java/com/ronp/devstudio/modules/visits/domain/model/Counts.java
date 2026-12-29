package com.ronp.devstudio.modules.visits.domain.model;

/** Vistas de página y visitantes (únicos por día) de un ámbito: total, sección o día. */
public record Counts(long views, long visitors) {

    public static final Counts ZERO = new Counts(0, 0);

    public Counts {
        if (views < 0 || visitors < 0) {
            throw new IllegalArgumentException("Los contadores no pueden ser negativos");
        }
        if (visitors > views) {
            throw new IllegalArgumentException("No puede haber más visitantes que vistas");
        }
    }

    /** Suma una vista y, si corresponde, un visitante. */
    public Counts plus(boolean newVisitor) {
        return new Counts(views + 1, visitors + (newVisitor ? 1 : 0));
    }
}
