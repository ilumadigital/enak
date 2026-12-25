CREATE TABLE IF NOT EXISTS gateway_orders (
    attempt_id CHAR(32) PRIMARY KEY,
    gateway_ref VARCHAR(27) NOT NULL UNIQUE,
    account_tag CHAR(64) NOT NULL,
    phase VARCHAR(16) NOT NULL,
    secret TEXT,
    redirect_url TEXT,
    next_check BIGINT NOT NULL,
    checks INT UNSIGNED NOT NULL DEFAULT 0,
    notified BIGINT,
    INDEX (phase,next_check),
    FOREIGN KEY(attempt_id) REFERENCES attempts(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS gateway_notices (
    event_key CHAR(64) PRIMARY KEY,
    attempt_id CHAR(32) NOT NULL,
    received BIGINT NOT NULL,
    FOREIGN KEY(attempt_id) REFERENCES attempts(id)
) ENGINE=InnoDB;
