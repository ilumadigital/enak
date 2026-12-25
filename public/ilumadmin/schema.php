<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') { http_response_code(404); exit; }

// MySQL DDL commits implicitly. Resume incomplete version 1 only when our marker is present.
function migrate(PDO $db): void {
    $mutex='enak-ia:'.substr(hash('sha256',(string)value($db,'SELECT DATABASE()')),0,48);
    if ((int)value($db,'SELECT GET_LOCK(?,5)',[$mutex])!==1) throw new RuntimeException('busy');
    try {
        $tables=run($db,"SELECT TABLE_NAME FROM information_schema.tables
            WHERE TABLE_SCHEMA=DATABASE() AND LEFT(TABLE_NAME,8)='enak_ia_'")->fetchAll(PDO::FETCH_COLUMN);
        if ($tables && !in_array('enak_ia_schema',$tables,true)) throw new RuntimeException('conflict');
        $suffix=' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
        if (!$tables) {
            $db->exec("CREATE TABLE enak_ia_schema (version INT PRIMARY KEY, label VARCHAR(50) NOT NULL, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)".$suffix);
            $db->exec("INSERT INTO enak_ia_schema(version,label) VALUES (0,'iluma-enak-admin')");
        }
        if (value($db,'SELECT label FROM enak_ia_schema WHERE version=0')!=='iluma-enak-admin') throw new RuntimeException('conflict');
        $version=(int)value($db,'SELECT MAX(version) FROM enak_ia_schema');
        if ($version===IA_SCHEMA) return;
        if ($version===1) { migratePortals($db,$suffix); return; }
        if ($version!==0) throw new RuntimeException('schema');
        $defs=[
            'staff'=>"id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, email VARCHAR(190) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
                role ENUM('office','instructor','director','super') NOT NULL, active TINYINT NOT NULL DEFAULT 1,
                revision INT NOT NULL DEFAULT 1, password_hash VARCHAR(255) NOT NULL, otp_seed VARCHAR(255) NOT NULL,
                last_otp BIGINT NOT NULL DEFAULT 0, last_login DATETIME NULL",
            'features'=>"module VARCHAR(32) PRIMARY KEY, enabled TINYINT NOT NULL DEFAULT 1",
            'limits'=>"bucket CHAR(64) PRIMARY KEY, expires BIGINT NOT NULL, hits INT NOT NULL, INDEX(expires)",
            'audit'=>"id BIGINT AUTO_INCREMENT PRIMARY KEY, actor_id INT NULL, event_name VARCHAR(80) NOT NULL,
                target_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(actor_id) REFERENCES enak_ia_staff(id)",
            'leads'=>"id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, contact VARCHAR(190) NOT NULL,
                track VARCHAR(20) NOT NULL, stage VARCHAR(20) NOT NULL DEFAULT 'new', follow_up DATE NULL,
                revision INT NOT NULL DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(stage,follow_up)",
            'students'=>"id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE,
                lead_id INT NULL UNIQUE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(lead_id) REFERENCES enak_ia_leads(id)",
            'classes'=>"id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(90) NOT NULL UNIQUE, track VARCHAR(20) NOT NULL,
                trainer_id INT NOT NULL, capacity SMALLINT UNSIGNED NOT NULL, FOREIGN KEY(trainer_id) REFERENCES enak_ia_staff(id)",
            'lessons'=>"id INT AUTO_INCREMENT PRIMARY KEY, class_id INT NOT NULL, starts_at DATETIME NOT NULL, place VARCHAR(120) NOT NULL,
                revision INT NOT NULL DEFAULT 1, UNIQUE(class_id, starts_at), FOREIGN KEY(class_id) REFERENCES enak_ia_classes(id)",
            'enrolments'=>"id INT AUTO_INCREMENT PRIMARY KEY, student_id INT NOT NULL, class_id INT NOT NULL,
                approved TINYINT NOT NULL DEFAULT 0, revision INT NOT NULL DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(student_id,class_id), FOREIGN KEY(student_id) REFERENCES enak_ia_students(id), FOREIGN KEY(class_id) REFERENCES enak_ia_classes(id)",
            'marks'=>"lesson_id INT NOT NULL, student_id INT NOT NULL, mark ENUM('present','absent','late','excused') NOT NULL, actor_id INT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, PRIMARY KEY(lesson_id,student_id),
                FOREIGN KEY(student_id) REFERENCES enak_ia_students(id), FOREIGN KEY(lesson_id) REFERENCES enak_ia_lessons(id), FOREIGN KEY(actor_id) REFERENCES enak_ia_staff(id)",
            'receipts'=>"id INT AUTO_INCREMENT PRIMARY KEY, enrolment_id INT NOT NULL, cents INT UNSIGNED NOT NULL,
                reference VARCHAR(64) NOT NULL UNIQUE, actor_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(enrolment_id) REFERENCES enak_ia_enrolments(id), FOREIGN KEY(actor_id) REFERENCES enak_ia_staff(id)"
        ];
        foreach($defs as $table=>$definition) {
            $db->exec("CREATE TABLE IF NOT EXISTS enak_ia_{$table} ($definition)".$suffix);
        }
        transaction($db,function() use($db){
            foreach (IA_MODULES as $module=>$label) run($db,'INSERT INTO enak_ia_features(module) VALUES(?)',[$module]);
            run($db,"INSERT INTO enak_ia_schema(version,label) VALUES(?,'staff-attendance-crm')",[1]);
        });
        migratePortals($db,$suffix);
    } finally { value($db,'SELECT RELEASE_LOCK(?)',[$mutex]); }
}

// Additive migration. DDL can be retried after an interruption without rotating the owner's key.
function migratePortals(PDO $db,string $suffix): void {
    $tables=[
        'portal'=>"id INT PRIMARY KEY, password_hash VARCHAR(255) NOT NULL DEFAULT '', revision INT NOT NULL DEFAULT 1,
            photo MEDIUMBLOB NULL, FOREIGN KEY(id) REFERENCES enak_ia_students(id)",
        'devices'=>"id INT AUTO_INCREMENT PRIMARY KEY, area ENUM('staff','student') NOT NULL, account_id INT NOT NULL,
            revision INT NOT NULL, token_hash CHAR(64) NOT NULL UNIQUE, label VARCHAR(100) NOT NULL,
            seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, expires BIGINT NOT NULL, INDEX(area,account_id), INDEX(expires)",
        'grades'=>"lesson_id INT NOT NULL, student_id INT NOT NULL, score TINYINT UNSIGNED NOT NULL, actor_id INT NOT NULL,
            PRIMARY KEY(lesson_id,student_id), FOREIGN KEY(lesson_id) REFERENCES enak_ia_lessons(id),
            FOREIGN KEY(student_id) REFERENCES enak_ia_students(id), FOREIGN KEY(actor_id) REFERENCES enak_ia_staff(id)",
        'awards'=>"id INT AUTO_INCREMENT PRIMARY KEY, enrolment_id INT NOT NULL, title VARCHAR(100) NOT NULL,
            serial VARCHAR(64) NOT NULL, issuer VARCHAR(100) NOT NULL, issued DATE NOT NULL, expires DATE NULL, active TINYINT NOT NULL DEFAULT 1,
            UNIQUE(issuer,serial), FOREIGN KEY(enrolment_id) REFERENCES enak_ia_enrolments(id)",
        'purchases'=>"receipt_id INT PRIMARY KEY, item VARCHAR(100) NOT NULL, renew DATE NULL,
            FOREIGN KEY(receipt_id) REFERENCES enak_ia_receipts(id)",
        'resources'=>"id INT AUTO_INCREMENT PRIMARY KEY, class_id INT NOT NULL, title VARCHAR(120) NOT NULL,
            body TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, active TINYINT NOT NULL DEFAULT 1,
            FOREIGN KEY(class_id) REFERENCES enak_ia_classes(id)",
        'messages'=>"id INT AUTO_INCREMENT PRIMARY KEY, student_id INT NOT NULL, sender_id INT NULL,
            body TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, seen TINYINT NOT NULL DEFAULT 0,
            FOREIGN KEY(student_id) REFERENCES enak_ia_students(id), FOREIGN KEY(sender_id) REFERENCES enak_ia_staff(id)"
    ];
    foreach ($tables as $table=>$definition) $db->exec("CREATE TABLE IF NOT EXISTS enak_ia_{$table} ($definition)".$suffix);
    transaction($db,function() use($db) {
        run($db,'INSERT INTO enak_ia_portal(id) SELECT id FROM enak_ia_students');
        run($db,"UPDATE enak_ia_staff SET otp_seed='',last_otp=0,revision=revision+1 WHERE role<>'super'");
        run($db,"INSERT INTO enak_ia_schema(version,label) VALUES(2,'enak-portals')");
    });
}
