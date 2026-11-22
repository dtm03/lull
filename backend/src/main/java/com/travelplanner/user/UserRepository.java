package com.travelplanner.user;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("""
            select u from User u
            where lower(u.email) like lower(concat('%', :term, '%'))
               or lower(u.displayName) like lower(concat('%', :term, '%'))
            order by u.displayName
            """)
    List<User> search(@Param("term") String term);
}
