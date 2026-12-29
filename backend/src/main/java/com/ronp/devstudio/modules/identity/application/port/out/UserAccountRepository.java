package com.ronp.devstudio.modules.identity.application.port.out;

import com.ronp.devstudio.modules.identity.domain.model.Email;
import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface UserAccountRepository {

    Optional<UserAccount> findById(UUID id);

    Optional<UserAccount> findByEmail(Email email);

    /** Inserta si el correo no existe; false si otra petición lo registró antes (carrera). */
    boolean insertIfAbsent(UserAccount account);

    void update(UserAccount account);

    /** Elimina la cuenta y, en cascada, sus tokens y proyectos. */
    void delete(UUID id);

    /** Cuentas existentes con estos correos que aún no son dueñas. */
    java.util.List<UserAccount> findNonOwners(Set<String> emails);
}
