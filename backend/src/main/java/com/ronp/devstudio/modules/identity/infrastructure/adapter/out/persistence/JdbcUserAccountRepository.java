package com.ronp.devstudio.modules.identity.infrastructure.adapter.out.persistence;

import com.ronp.devstudio.modules.identity.application.port.out.UserAccountRepository;
import com.ronp.devstudio.modules.identity.domain.model.AccountStatus;
import com.ronp.devstudio.modules.identity.domain.model.Email;
import com.ronp.devstudio.modules.identity.domain.model.Role;
import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Cuentas en PostgreSQL (tabla user_account). Consultas parametrizadas, sin SQL dinámico. */
public class JdbcUserAccountRepository implements UserAccountRepository {

    private static final String COLUMNS = "id, email, display_name, password_hash, role, plan, status, locale,"
            + " failed_logins, locked_until, credentials_version, created_at, updated_at, email_verified_at, last_login_at";

    private static final RowMapper<UserAccount> MAPPER = JdbcUserAccountRepository::map;

    private final JdbcClient jdbc;

    public JdbcUserAccountRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<UserAccount> findById(UUID id) {
        return jdbc.sql("select " + COLUMNS + " from user_account where id = :id")
                .param("id", id)
                .query(MAPPER)
                .optional();
    }

    @Override
    public Optional<UserAccount> findByEmail(Email email) {
        return jdbc.sql("select " + COLUMNS + " from user_account where email = :email")
                .param("email", email.value())
                .query(MAPPER)
                .optional();
    }

    @Override
    public boolean insertIfAbsent(UserAccount a) {
        return jdbc.sql("""
                        insert into user_account (id, email, display_name, password_hash, role, plan, status, locale,
                          failed_logins, locked_until, credentials_version, created_at, updated_at, email_verified_at,
                          last_login_at)
                        values (:id, :email, :name, :hash, :role, :plan, :status, :locale, :failed, :locked, :version,
                          :created, :updated, :verified, :lastLogin)
                        on conflict (email) do nothing
                        """)
                        .params(params(a))
                        .update()
                == 1;
    }

    @Override
    public void update(UserAccount a) {
        jdbc.sql("""
                        update user_account set display_name = :name, password_hash = :hash, role = :role,
                          plan = :plan, status = :status, locale = :locale, failed_logins = :failed,
                          locked_until = :locked, credentials_version = :version, updated_at = :updated,
                          email_verified_at = :verified, last_login_at = :lastLogin
                        where id = :id
                        """)
                .params(params(a))
                .update();
    }

    @Override
    public void delete(UUID id) {
        jdbc.sql("delete from user_account where id = :id").param("id", id).update();
    }

    @Override
    public List<UserAccount> findNonOwners(Set<String> emails) {
        if (emails.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("select " + COLUMNS + " from user_account where role <> 'OWNER' and email in (:emails)")
                .param("emails", List.copyOf(emails))
                .query(MAPPER)
                .list();
    }

    private static java.util.Map<String, Object> params(UserAccount a) {
        var p = new java.util.HashMap<String, Object>();
        p.put("id", a.id());
        p.put("email", a.email().value());
        p.put("name", a.displayName());
        p.put("hash", a.passwordHash());
        p.put("role", a.role().name());
        p.put("plan", a.plan());
        p.put("status", a.status().name());
        p.put("locale", a.locale());
        p.put("failed", a.failedLogins());
        p.put("locked", ts(a.lockedUntil()));
        p.put("version", a.credentialsVersion());
        p.put("created", ts(a.createdAt()));
        p.put("updated", ts(a.updatedAt()));
        p.put("verified", ts(a.emailVerifiedAt()));
        p.put("lastLogin", ts(a.lastLoginAt()));
        return p;
    }

    static OffsetDateTime ts(Instant instant) {
        return instant == null ? null : instant.atOffset(ZoneOffset.UTC);
    }

    static Instant instant(ResultSet rs, String column) throws SQLException {
        OffsetDateTime value = rs.getObject(column, OffsetDateTime.class);
        return value == null ? null : value.toInstant();
    }

    private static UserAccount map(ResultSet rs, int row) throws SQLException {
        return new UserAccount(
                rs.getObject("id", UUID.class),
                new Email(rs.getString("email")),
                rs.getString("display_name"),
                rs.getString("password_hash"),
                Role.valueOf(rs.getString("role")),
                rs.getString("plan"),
                AccountStatus.valueOf(rs.getString("status")),
                rs.getString("locale"),
                rs.getInt("failed_logins"),
                instant(rs, "locked_until"),
                rs.getInt("credentials_version"),
                instant(rs, "created_at"),
                instant(rs, "updated_at"),
                instant(rs, "email_verified_at"),
                instant(rs, "last_login_at"));
    }
}
