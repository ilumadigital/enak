CREATE TABLE IF NOT EXISTS archive_entries (
    source_id BIGINT UNSIGNED PRIMARY KEY,
    source_path VARCHAR(512) NOT NULL,
    locale CHAR(2) NOT NULL,
    slug VARCHAR(80) NOT NULL,
    source_hash CHAR(64) NOT NULL,
    imported_at BIGINT NOT NULL,
    UNIQUE (slug,locale),
    UNIQUE (source_path,locale)
) ENGINE=InnoDB;
