package ru.ttravel.orchestrator.order;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final EntityManager entityManager;

    public UserService(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    /**
     * Гарантирует, что в orchestrator-схеме есть строка пользователя
     * с указанным id. Используется native query, чтобы вставить id
     * без загрузки полей email/name/phone (их может не быть в токене).
     */
    @Transactional
    public void ensureUserExists(Long userId) {
        if (userId == null) {
            return;
        }

        entityManager.createNativeQuery(
                        """
                        INSERT INTO orchestrator.users (id, email, phone, name)
                        VALUES (:id, NULL, NULL, NULL)
                        ON CONFLICT (id) DO NOTHING
                        """
                )
                .setParameter("id", userId)
                .executeUpdate();
    }
}
