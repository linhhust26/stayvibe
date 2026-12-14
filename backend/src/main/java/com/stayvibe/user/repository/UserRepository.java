package com.stayvibe.user.repository;

import com.stayvibe.user.entity.User;
import com.stayvibe.user.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByKeycloakId(String keycloakId);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findAllByRole(UserRole role);
}
