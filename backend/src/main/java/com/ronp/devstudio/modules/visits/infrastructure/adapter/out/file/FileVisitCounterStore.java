package com.ronp.devstudio.modules.visits.infrastructure.adapter.out.file;

import com.ronp.devstudio.modules.visits.application.port.out.VisitCounterStore;
import com.ronp.devstudio.modules.visits.domain.model.Counts;
import com.ronp.devstudio.modules.visits.domain.model.Section;
import com.ronp.devstudio.modules.visits.domain.model.VisitEvent;
import com.ronp.devstudio.modules.visits.domain.model.VisitLedger;
import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.Map;
import java.util.Objects;
import java.util.Properties;
import java.util.TreeMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Almacén de visitas en un archivo de texto ({@code clave=valor}) del servidor.
 *
 * <p>Los contadores viven en memoria y se escriben cada {@code flushInterval} si cambiaron, y al
 * apagar la aplicación. La escritura es atómica (archivo temporal + renombrado): un corte de luz
 * deja el archivo anterior intacto. Un archivo dañado no impide arrancar: se registra y se empieza
 * de cero sin sobrescribirlo hasta la siguiente visita.
 */
public final class FileVisitCounterStore implements VisitCounterStore, AutoCloseable {

    private static final Logger log = LoggerFactory.getLogger(FileVisitCounterStore.class);
    private static final String FORMAT = "1";

    private final Path file;
    private final int retainDays;
    private final ScheduledExecutorService flusher;
    private VisitLedger ledger;
    private boolean dirty;

    public FileVisitCounterStore(Path file, Duration flushInterval, int retainDays, Clock clock) {
        this.file = Objects.requireNonNull(file, "file");
        this.retainDays = retainDays;
        this.ledger = load(file, LocalDate.now(clock));
        this.flusher = Executors.newSingleThreadScheduledExecutor(Thread.ofPlatform()
                .daemon()
                .name("visits-flush")
                .factory());
        long every = Math.max(1, flushInterval.toSeconds());
        flusher.scheduleWithFixedDelay(this::flushQuietly, every, every, TimeUnit.SECONDS);
    }

    @Override
    public synchronized void record(VisitEvent event) {
        ledger = ledger.record(event, retainDays);
        dirty = true;
    }

    @Override
    public synchronized VisitLedger ledger() {
        return ledger;
    }

    /** Escribe si hubo cambios. Visible para las pruebas. */
    public void flush() throws IOException {
        VisitLedger snapshot;
        synchronized (this) {
            if (!dirty) {
                return;
            }
            snapshot = ledger;
            dirty = false;
        }
        try {
            write(snapshot);
        } catch (IOException e) {
            synchronized (this) {
                dirty = true;
            }
            throw e;
        }
    }

    @Override
    public void close() {
        flusher.shutdown();
        flushQuietly();
    }

    private void flushQuietly() {
        try {
            flush();
        } catch (IOException | RuntimeException e) {
            log.warn("No se pudo guardar el contador de visitas en {}: {}", file, e.getMessage());
        }
    }

    private void write(VisitLedger snapshot) throws IOException {
        Properties props = new Properties();
        props.setProperty("format", FORMAT);
        props.setProperty("since", snapshot.since().toString());
        put(props, "total", snapshot.total());
        snapshot.sections().forEach((section, counts) -> put(props, "section." + section.key(), counts));
        snapshot.daily().forEach((day, counts) -> put(props, "day." + day, counts));
        Path parent = file.toAbsolutePath().getParent();
        Files.createDirectories(parent);
        Path temp = Files.createTempFile(parent, ".visits-", ".tmp");
        try {
            try (Writer out = Files.newBufferedWriter(temp, StandardCharsets.UTF_8)) {
                props.store(out, "RONP Dev Studio · contador de visitas (solo cifras agregadas)");
            }
            try {
                Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
            }
        } finally {
            Files.deleteIfExists(temp);
        }
    }

    private static void put(Properties props, String prefix, Counts counts) {
        props.setProperty(prefix + ".views", Long.toString(counts.views()));
        props.setProperty(prefix + ".visitors", Long.toString(counts.visitors()));
    }

    static VisitLedger load(Path file, LocalDate today) {
        if (!Files.isRegularFile(file)) {
            return VisitLedger.empty(today);
        }
        Properties props = new Properties();
        try (Reader in = Files.newBufferedReader(file, StandardCharsets.UTF_8)) {
            props.load(in);
            LocalDate since = LocalDate.parse(props.getProperty("since", today.toString()));
            Map<Section, Counts> sections = new EnumMap<>(Section.class);
            for (Section section : Section.values()) {
                sections.put(section, read(props, "section." + section.key()));
            }
            Map<LocalDate, Counts> daily = new TreeMap<>();
            for (String name : props.stringPropertyNames()) {
                if (name.startsWith("day.") && name.endsWith(".views")) {
                    String day = name.substring(4, name.length() - ".views".length());
                    daily.put(LocalDate.parse(day), read(props, "day." + day));
                }
            }
            return new VisitLedger(since, read(props, "total"), sections, daily);
        } catch (IOException | RuntimeException e) {
            // DateTimeParseException, NumberFormatException o contadores incoherentes.
            log.error("Archivo de visitas ilegible ({}): se empieza de cero. {}", file, e.getMessage());
            return VisitLedger.empty(today);
        }
    }

    private static Counts read(Properties props, String prefix) {
        return new Counts(
                Long.parseLong(props.getProperty(prefix + ".views", "0").trim()),
                Long.parseLong(props.getProperty(prefix + ".visitors", "0").trim()));
    }
}
