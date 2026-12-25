CREATE TABLE IF NOT EXISTS waiting_list (
    ticket BIGINT AUTO_INCREMENT PRIMARY KEY,
    request_id CHAR(32) NOT NULL UNIQUE,
    class_id INT NOT NULL,
    email_tag CHAR(64) NOT NULL,
    locale CHAR(2) NOT NULL,
    invited_until BIGINT,
    UNIQUE (class_id,email_tag),
    INDEX (class_id,ticket),
    FOREIGN KEY (class_id) REFERENCES classes(id),
    FOREIGN KEY (request_id) REFERENCES requests(id)
) ENGINE=InnoDB;
