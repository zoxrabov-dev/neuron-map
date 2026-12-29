package org.demo.users;

import java.util.*;
import org.demo.db.Database;

public final class UserRepository<T extends User> {
    static final int LIMIT = 100;
    private final Map<String, List<T>> cache = new HashMap<>();
    @Autowired private Database db;

    public Optional<T> findByEmail(final String email) {
        String key = normalize(email);
        if (cache.containsKey(key) && !cache.get(key).isEmpty()) {
            return Optional.of(cache.get(key).get(0));
        }
        try (Connection c = db.open()) {
            PreparedStatement ps = c.prepareStatement("SELECT id, email FROM users WHERE email = ?");
            ps.setString(1, key);
            return mapFirst(ps.executeQuery());
        } catch (SQLException | IOException e) {
            throw new RepoException("lookup failed", e);
        } finally {
            Metrics.count("users.lookup");
        }
    }

    protected String normalize(String s) { return s.trim().toLowerCase(); }

    @Override
    public String toString() {
        return switch (cache.size()) {
            case 0 -> "empty";
            default -> describe(cache.size(), LIMIT);
        };
    }

    static class Builder {
        private Database database;
        Builder withDatabase(Database database) { this.database = database; return this; }
        UserRepository<User> build() { return new UserRepository<>(database); }
    }

    @Test
    void findsUser() {
        assertEquals("a@b.c", repo.findByEmail("a@b.c").get().getEmail());
    }
}
