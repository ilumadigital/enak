CREATE TABLE IF NOT EXISTS class_versions (
    class_id INT NOT NULL,
    revision INT NOT NULL,
    recorded BIGINT NOT NULL,
    details TEXT NOT NULL,
    PRIMARY KEY (class_id, revision),
    FOREIGN KEY(class_id) REFERENCES classes(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS course_rates (
    course VARCHAR(32) NOT NULL,
    revision INT NOT NULL,
    discount_percent INT UNSIGNED NOT NULL,
    upgrade_cents INT UNSIGNED NOT NULL,
    recorded BIGINT NOT NULL,
    PRIMARY KEY(course,revision)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS class_terms (
    class_id INT PRIMARY KEY,
    venue VARCHAR(100) NOT NULL,
    instructor VARCHAR(100) NOT NULL,
    cutoff BIGINT,
    offer_cents INT UNSIGNED,
    offer_from BIGINT,
    offer_until BIGINT,
    FOREIGN KEY(class_id) REFERENCES classes(id)
) ENGINE=InnoDB;
