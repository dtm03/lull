package com.travelplanner.document;

import com.travelplanner.common.ApiException;
import com.travelplanner.config.TravelPlannerProperties;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** Stores uploaded ticket files on local disk, one folder per user. */
@Component
public class DocumentStorage {

    private final Path root;

    public DocumentStorage(TravelPlannerProperties properties) {
        this.root = Path.of(properties.storage().documentsDir()).toAbsolutePath().normalize();
    }

    public String store(UUID ownerId, String originalName, byte[] content) {
        String safeName = sanitize(originalName);
        Path directory = root.resolve(ownerId.toString());
        Path target = directory.resolve(UUID.randomUUID() + "-" + safeName);
        try {
            Files.createDirectories(directory);
            Files.write(target, content);
        } catch (IOException e) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not save the uploaded file");
        }
        return root.relativize(target).toString().replace('\\', '/');
    }

    public byte[] read(String storagePath) {
        Path target = root.resolve(storagePath).normalize();
        if (!target.startsWith(root)) {
            throw ApiException.badRequest("Invalid document path");
        }
        try {
            return Files.readAllBytes(target);
        } catch (IOException e) {
            throw ApiException.notFound("Document file");
        }
    }

    public void delete(String storagePath) {
        Path target = root.resolve(storagePath).normalize();
        if (!target.startsWith(root)) {
            return;
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // A leftover file is harmless; the database row is what matters.
        }
    }

    /** Strips any path information a client might have sent along with the file name. */
    private static String sanitize(String originalName) {
        String name = originalName == null ? "upload" : originalName;
        name = name.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1);
        name = name.replaceAll("[^A-Za-z0-9._-]", "_");
        if (name.isBlank() || name.equals(".") || name.equals("..")) {
            name = "upload";
        }
        return name.length() > 120 ? name.substring(name.length() - 120) : name.toLowerCase(Locale.ROOT);
    }
}
