package com.stayvibe.user.repository;

import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByKeycloakId(String keycloakId);

    boolean existsByEmailIgnoreCase(String email);

    long countByRole(UserRole role);

    @Query("""
            select account from User account where (:role is null or account.role = :role)
                and (:term = '' or locate(:term, lower(account.fullName)) > 0 or locate(:term, lower(account.email)) > 0)
            """)
    Page<User> searchUsers(UserRole role, String term, Pageable pageable);

    List<User> findByRoleAndAssignedHotelOwnerIdOrderByFullNameAsc(UserRole role, Long ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select account from User account where account.id = :id")
    Optional<User> findByIdForUpdate(Long id);

    List<User> findAllByRole(UserRole role);
}
