-- Database for ONLY the two requested features:
-- 1) working user login
-- 2) certificate template editor

CREATE DATABASE IF NOT EXISTS capstone_certificate_editor
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE capstone_certificate_editor;

DROP TABLE IF EXISTS certificate_templates;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role ENUM('SYSTEM_ADMIN', 'OFFICE_STAFF') NOT NULL DEFAULT 'OFFICE_STAFF',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE certificate_templates (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    template_name VARCHAR(150) NOT NULL,
    design_json LONGTEXT NOT NULL,
    updated_by INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_template_user
        FOREIGN KEY (updated_by) REFERENCES users(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

-- Demo password: Capstone123!
INSERT INTO users (username, email, password_hash, full_name, role)
VALUES (
    'office_staff',
    'office_staff@isatu.local',
    '$2y$12$jh38GGYtNzVm.bfiI09a/e.KWBH0JW4mbz/BrzqLOs7XpIHTgG2Hm',
    'Office Staff Demo',
    'OFFICE_STAFF'
);

INSERT INTO certificate_templates (template_name, design_json, updated_by)
VALUES (
    'Certificate of Participation',
    '{"elements":[
        {"id":"seed-name","type":"participant_name","content":"{{participant_name}}","x":250,"y":250,"w":460,"h":65,"fontSize":36,"bold":true,"align":"center","z":1},
        {"id":"seed-event","type":"event_name","content":"{{event_name}}","x":300,"y":335,"w":360,"h":48,"fontSize":24,"bold":false,"align":"center","z":2},
        {"id":"seed-date","type":"event_date","content":"{{event_date}}","x":365,"y":395,"w":230,"h":42,"fontSize":20,"bold":false,"align":"center","z":3},
        {"id":"seed-sign","type":"signature","content":"Authorized Signature","x":350,"y":465,"w":260,"h":60,"fontSize":24,"bold":false,"align":"center","z":4},
        {"id":"seed-id","type":"certificate_id","content":"ID: {{certificate_id}}","x":650,"y":530,"w":250,"h":36,"fontSize":16,"bold":false,"align":"right","z":5},
        {"id":"seed-qr","type":"qr","content":"","x":60,"y":450,"w":105,"h":105,"fontSize":16,"bold":false,"align":"center","z":6}
    ]}',
    1
);
