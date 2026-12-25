CREATE TABLE IF NOT EXISTS staff (
 login VARCHAR(80) PRIMARY KEY, digest VARCHAR(255) NOT NULL, role_name VARCHAR(24) NOT NULL,
 otp TEXT, last_step BIGINT DEFAULT 0
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS limits_log (
 bucket CHAR(64) PRIMARY KEY, hits INT NOT NULL, until_time BIGINT NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS history (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, actor VARCHAR(80), action_name VARCHAR(60), ref VARCHAR(128), at_time BIGINT NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS classes (
 id INT AUTO_INCREMENT PRIMARY KEY, course VARCHAR(32) NOT NULL, starts DATETIME NOT NULL,
 capacity INT UNSIGNED NOT NULL, tuition INT UNSIGNED NOT NULL, fee INT UNSIGNED NOT NULL DEFAULT 0,
 revision INT NOT NULL DEFAULT 1, active BOOLEAN DEFAULT 1, UNIQUE(course,starts)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS purchases (
 ref CHAR(32) PRIMARY KEY, request_key CHAR(32) NOT NULL UNIQUE, customer TEXT NOT NULL, snapshot TEXT NOT NULL,
 cents INT UNSIGNED NOT NULL, state VARCHAR(24) NOT NULL, created BIGINT NOT NULL, locale CHAR(2), terms VARCHAR(32)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS attempts (
 id CHAR(32) PRIMARY KEY, ref CHAR(32) UNIQUE REFERENCES purchases(ref), provider VARCHAR(16), status VARCHAR(24), txn VARCHAR(80) UNIQUE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS holds (
 ref CHAR(32) REFERENCES purchases(ref), class_id INT REFERENCES classes(id), phase VARCHAR(12), expires BIGINT NOT NULL,
 PRIMARY KEY(ref,class_id), INDEX(class_id,phase,expires)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS events (
 event_id VARCHAR(96) PRIMARY KEY, attempt CHAR(32), outcome VARCHAR(32), received BIGINT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS students (
 ref CHAR(32) PRIMARY KEY REFERENCES purchases(ref), dossier VARCHAR(20), enrolled BIGINT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS outbox (
 ref CHAR(32), kind VARCHAR(32), payload TEXT NOT NULL, status VARCHAR(24), PRIMARY KEY(ref,kind)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS requests (
 id CHAR(32) PRIMARY KEY, kind VARCHAR(20), body TEXT, created BIGINT, phase VARCHAR(24), version INT DEFAULT 0, owner_name VARCHAR(80)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS offers (
 id CHAR(32) PRIMARY KEY, request_id CHAR(32) REFERENCES requests(id), revision INT, expires BIGINT, cents INT UNSIGNED,
 detail TEXT, accepted BIGINT, paid_ref CHAR(32), UNIQUE(request_id,revision)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS pages (
 slug VARCHAR(80), locale CHAR(2), revision INT, published INT, PRIMARY KEY(slug,locale)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS versions (
 slug VARCHAR(80), locale CHAR(2), revision INT, body TEXT, PRIMARY KEY(slug,locale,revision)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS grants_private (
 ref CHAR(32), asset VARCHAR(80), expires BIGINT, revoked BOOLEAN DEFAULT 0, PRIMARY KEY(ref,asset)
) ENGINE=InnoDB;
