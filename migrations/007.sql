CREATE TABLE IF NOT EXISTS class_moves (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ref CHAR(32) NOT NULL,
    previous_class INT NOT NULL,
    next_class INT NOT NULL,
    moved_at BIGINT NOT NULL,
    actor VARCHAR(80) NOT NULL,
    FOREIGN KEY(ref) REFERENCES students(ref),
    FOREIGN KEY(previous_class) REFERENCES classes(id),
    FOREIGN KEY(next_class) REFERENCES classes(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS attendance (
    ref CHAR(32) NOT NULL,
    class_id INT NOT NULL,
    revision INT NOT NULL,
    present BOOLEAN NOT NULL,
    marked_at BIGINT NOT NULL,
    actor VARCHAR(80) NOT NULL,
    PRIMARY KEY (ref,class_id,revision),
    FOREIGN KEY (ref,class_id) REFERENCES holds(ref,class_id)
) ENGINE=InnoDB;
