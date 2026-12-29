package com.ronp.devstudio.modules.identity.infrastructure.adapter.out.persistence;

import com.ronp.devstudio.modules.identity.application.port.out.AccountTokenRepository;
import com.ronp.devstudio.modules.identity.domain.model.TokenPurpose;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.support.TransactionTemplate;

public class JdbcAccountTokenRepository implements AccountTokenRepository {

    private final JdbcClient jdbc;
    private final TransactionTemplate tx;

    public JdbcAccountTokenRepository(JdbcClient jdbc, TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.tx = tx;
    }

    @Override
    public void replace(byte[] tokenHash, UUID userId, TokenPurpose purpose, Instant expiresAt, Instant now) {
        tx.executeWithoutResult(status -> {
            jdbc.sql("delete from account_token where user_id = :user and purpose = :purpose and used_at is null")
                    .param("user", userId)
                    .param("purpose", purpose.name())
                    .update();
            jdbc.sql("""
                            insert into account_token (token_hash, user_id, purpose, expires_at, created_at)
                            values (:hash, :user, :purpose, :expires, :now)
                            """)
                    .param("hash", tokenHash)
                    .param("user", userId)
                    .param("purpose", purpose.name())
                    .param("expires", JdbcUserAccountRepository.ts(expiresAt))
                    .param("now", JdbcUserAccountRepository.ts(now))
                    .update();
        });
    }

    @Override
    public Optional<UUID> consume(byte[] tokenHash, TokenPurpose purpose, Instant now) {
        return jdbc.sql("""
                        update account_token set used_at = :now
                        where token_hash = :hash and purpose = :purpose and used_at is null and expires_at > :now
                        returning user_id
                        """)
                .param("now", JdbcUserAccountRepository.ts(now))
                .param("hash", tokenHash)
                .param("purpose", purpose.name())
                .query((rs, i) -> rs.getObject("user_id", UUID.class))
                .optional();
    }

    @Override
    public void deleteAll(UUID userId, TokenPurpose purpose) {
        jdbc.sql("delete from account_token where user_id = :user and purpose = :purpose")
                .param("user", userId)
                .param("purpose", purpose.name())
                .update();
    }

    @Override
    public int purgeExpired(Instant now) {
        return jdbc.sql("delete from account_token where expires_at < :limit or used_at < :limit")
                .param("limit", JdbcUserAccountRepository.ts(now.minusSeconds(7 * 24 * 3600)))
                .update();
    }
}
