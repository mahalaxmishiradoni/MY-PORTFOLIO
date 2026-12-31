-- =============================================================================
-- Portfolio Database Schema
-- Application : Personal Portfolio Management — Mahalaxmi Raju Shiradoni
-- Engine      : MySQL 8.0+  |  InnoDB  |  utf8mb4
-- =============================================================================

CREATE DATABASE IF NOT EXISTS portfolio_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE portfolio_db;

-- =============================================================================
-- TABLE: admin_users
-- Stores credentials for the admin panel login.
-- =============================================================================
CREATE TABLE IF NOT EXISTS admin_users (
  id            INT           NOT NULL AUTO_INCREMENT,
  username      VARCHAR(100)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  email         VARCHAR(255)  DEFAULT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_username (username)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Admin panel user accounts';


-- =============================================================================
-- TABLE: profile
-- A single-row table holding the owner's public portfolio information.
-- =============================================================================
CREATE TABLE IF NOT EXISTS profile (
  id                   INT           NOT NULL AUTO_INCREMENT,
  full_name            VARCHAR(200)  DEFAULT NULL,
  professional_title   VARCHAR(200)  DEFAULT NULL,
  introduction         TEXT          DEFAULT NULL,
  about_me             LONGTEXT      DEFAULT NULL,
  email                VARCHAR(255)  DEFAULT NULL,
  linkedin_url         VARCHAR(500)  DEFAULT NULL,
  github_url           VARCHAR(500)  DEFAULT NULL,
  profile_photo_path   VARCHAR(500)  DEFAULT NULL,
  resume_path          VARCHAR(500)  DEFAULT NULL,
  created_at           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Portfolio owner profile — expected to contain exactly one row';


-- =============================================================================
-- TABLE: skills
-- Technical skills grouped by category and ordered for display.
-- =============================================================================
CREATE TABLE IF NOT EXISTS skills (
  id            INT           NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100)  NOT NULL,
  category      VARCHAR(100)  NOT NULL,
  display_order INT           NOT NULL DEFAULT 0,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_skills_category (category),
  KEY idx_skills_display_order (display_order)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Technical skills with category grouping';


-- =============================================================================
-- TABLE: projects
-- Portfolio projects with optional JSON arrays for highlights and technologies.
-- =============================================================================
CREATE TABLE IF NOT EXISTS projects (
  id                  INT           NOT NULL AUTO_INCREMENT,
  name                VARCHAR(200)  NOT NULL,
  description         LONGTEXT      DEFAULT NULL,
  highlights          JSON          DEFAULT NULL   COMMENT 'JSON array of bullet-point highlights',
  technologies_used   JSON          DEFAULT NULL   COMMENT 'JSON array of technology names',
  github_url          VARCHAR(500)  DEFAULT NULL,
  live_demo_url       VARCHAR(500)  DEFAULT NULL,
  screenshot_path     VARCHAR(500)  DEFAULT NULL,
  is_featured         TINYINT(1)    NOT NULL DEFAULT 0,
  display_order       INT           NOT NULL DEFAULT 0,
  created_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_projects_is_featured (is_featured),
  KEY idx_projects_display_order (display_order)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Portfolio projects';


-- =============================================================================
-- TABLE: certificates
-- Certification records with optional uploaded file reference.
-- =============================================================================
CREATE TABLE IF NOT EXISTS certificates (
  id                    INT           NOT NULL AUTO_INCREMENT,
  title                 VARCHAR(200)  NOT NULL,
  issuing_organisation  VARCHAR(200)  DEFAULT NULL,
  completion_date       DATE          DEFAULT NULL,
  file_path             VARCHAR(500)  DEFAULT NULL,
  file_type             VARCHAR(20)   DEFAULT NULL  COMMENT 'e.g. pdf, jpg, png',
  created_at            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Certificates and credentials';


-- =============================================================================
-- TABLE: education
-- Academic qualifications in reverse-chronological display order.
-- =============================================================================
CREATE TABLE IF NOT EXISTS education (
  id            INT                        NOT NULL AUTO_INCREMENT,
  degree        VARCHAR(200)               NOT NULL,
  institution   VARCHAR(200)               NOT NULL,
  location      VARCHAR(200)               DEFAULT NULL,
  grade_type    ENUM('CGPA','Percentage')  NOT NULL DEFAULT 'Percentage',
  grade_value   VARCHAR(50)                DEFAULT NULL,
  start_year    INT                        DEFAULT NULL,
  end_year      INT                        DEFAULT NULL,
  is_current    TINYINT(1)                 NOT NULL DEFAULT 0,
  display_order INT                        NOT NULL DEFAULT 0,
  created_at    DATETIME                   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME                   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_education_display_order (display_order)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Educational qualifications';


-- =============================================================================
-- TABLE: experience
-- Work and internship history. description stored as a JSON array of bullet
-- points to allow rich structured content.
-- =============================================================================
CREATE TABLE IF NOT EXISTS experience (
  id            INT           NOT NULL AUTO_INCREMENT,
  organisation  VARCHAR(200)  NOT NULL,
  position      VARCHAR(200)  NOT NULL,
  location      VARCHAR(200)  DEFAULT NULL,
  start_date    DATE          DEFAULT NULL,
  end_date      DATE          DEFAULT NULL,
  is_current    TINYINT(1)    NOT NULL DEFAULT 0,
  description   JSON          DEFAULT NULL  COMMENT 'JSON array of responsibility / achievement bullet points',
  display_order INT           NOT NULL DEFAULT 0,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_experience_display_order (display_order)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Work and internship experience';


-- =============================================================================
-- TABLE: achievements
-- Awards, recognitions, and other notable accomplishments.
-- =============================================================================
CREATE TABLE IF NOT EXISTS achievements (
  id            INT           NOT NULL AUTO_INCREMENT,
  title         VARCHAR(500)  NOT NULL,
  description   TEXT          DEFAULT NULL,
  display_order INT           NOT NULL DEFAULT 0,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_achievements_display_order (display_order)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Awards and notable achievements';


-- =============================================================================
-- TABLE: contact_messages
-- Inbound messages submitted through the public contact form.
-- No updated_at because messages are never edited after receipt.
-- =============================================================================
CREATE TABLE IF NOT EXISTS contact_messages (
  id         INT           NOT NULL AUTO_INCREMENT,
  name       VARCHAR(200)  NOT NULL,
  email      VARCHAR(255)  NOT NULL,
  subject    VARCHAR(500)  DEFAULT NULL,
  message    LONGTEXT      NOT NULL,
  is_read    TINYINT(1)    NOT NULL DEFAULT 0,
  created_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_contact_messages_is_read (is_read)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Contact form submissions from site visitors';


-- =============================================================================
-- SEED DATA
-- =============================================================================

-- -----------------------------------------------------------------------------
-- admin_users
-- NOTE: The password_hash below is a placeholder.
--       The backend replaces it with a real bcrypt hash on first setup.
-- -----------------------------------------------------------------------------
INSERT INTO admin_users (username, password_hash, email)
VALUES (
  'admin',
  '$2b$12$placeholder_will_be_replaced',
  'admin@portfolio.local'
);


-- -----------------------------------------------------------------------------
-- profile
-- -----------------------------------------------------------------------------
INSERT INTO profile (
  full_name,
  professional_title,
  introduction,
  about_me,
  email,
  linkedin_url,
  github_url
) VALUES (
  'Mahalaxmi Raju Shiradoni',
  'Aspiring Full-Stack Developer',
  'Passionate about building meaningful digital experiences through technology, creativity and continuous learning.',
  'I am Mahalaxmi Raju Shiradoni, a BCA student at KLE''s SSMS BCA College, Athani, with a strong passion for full-stack software development. I am continuously building my skills in frontend and backend development, database management, and modern web technologies. I believe in learning by doing — through academic projects, internships, and self-driven development. My goal is to become a proficient full-stack developer who creates meaningful, user-friendly digital solutions.',
  'mahalaxmi@example.com',
  'https://linkedin.com/in/mahalaxmi-shiradoni',
  'https://github.com/mahalaxmi-shiradoni'
);


-- -----------------------------------------------------------------------------
-- skills
-- Categories: Programming Languages | Frontend | Backend | Database | Tools
-- -----------------------------------------------------------------------------
INSERT INTO skills (name, category, display_order) VALUES
  -- Programming Languages
  ('Python',              'Programming Languages', 1),
  ('Java',                'Programming Languages', 2),
  -- Frontend
  ('HTML',                'Frontend',              1),
  ('CSS',                 'Frontend',              2),
  ('JavaScript',          'Frontend',              3),
  ('React.js',            'Frontend',              4),
  -- Backend
  ('Node.js',             'Backend',               1),
  ('Express.js',          'Backend',               2),
  -- Database
  ('MySQL',               'Database',              1),
  ('MongoDB',             'Database',              2),
  ('SQL',                 'Database',              3),
  ('CRUD Operations',     'Database',              4),
  -- Tools
  ('VS Code',             'Tools',                 1),
  ('Git',                 'Tools',                 2),
  ('GitHub',              'Tools',                 3),
  ('Git Bash',            'Tools',                 4),
  ('MongoDB Compass',     'Tools',                 5),
  ('XAMPP',               'Tools',                 6),
  ('Postman',             'Tools',                 7);


-- -----------------------------------------------------------------------------
-- projects
-- -----------------------------------------------------------------------------
INSERT INTO projects (
  name,
  description,
  highlights,
  technologies_used,
  is_featured,
  display_order
) VALUES (
  'Bharat Land Research & Governance Portal',
  'Developed a MERN-based web application to simplify land-related research and governance activities.',
  JSON_ARRAY(
    'Designed a user-friendly interface for accessing land-related information',
    'Implemented frontend and backend functionalities',
    'Used MongoDB, Express.js, React.js and Node.js',
    'Worked on data management and integration',
    'Contributed to a centralized platform for improving accessibility and management of land records'
  ),
  JSON_ARRAY(
    'MongoDB',
    'Express.js',
    'React.js',
    'Node.js'
  ),
  1,
  1
);


-- -----------------------------------------------------------------------------
-- certificates
-- -----------------------------------------------------------------------------
INSERT INTO certificates (title, issuing_organisation, completion_date)
VALUES
  ('UI/UX',                 'Seminarroom Education Pvt. Ltd., Bengaluru', NULL),
  ('Frontend Development',  'Seminarroom Education Pvt. Ltd., Bengaluru', NULL),
  ('Backend Development',   'Seminarroom Education Pvt. Ltd., Bengaluru', NULL);


-- -----------------------------------------------------------------------------
-- education  (display_order: 1 = most recent first)
-- -----------------------------------------------------------------------------
INSERT INTO education (
  degree, institution, location,
  grade_type, grade_value,
  start_year, end_year, is_current,
  display_order
) VALUES
  (
    'BCA',
    'KLE''s SSMS BCA College',
    'Athani',
    'CGPA', '8.89',
    2024, 2027, 1,
    1
  ),
  (
    'PUC',
    'Sai Nikethan PU College',
    'Athani',
    'Percentage', '93.33',
    NULL, 2024, 0,
    2
  ),
  (
    'SSLC',
    'SMT Kashibai Chikkatti English Medium High School',
    'Athani',
    'Percentage', '96.42',
    NULL, 2022, 0,
    3
  );


-- -----------------------------------------------------------------------------
-- experience
-- -----------------------------------------------------------------------------
INSERT INTO experience (
  organisation,
  position,
  location,
  start_date,
  end_date,
  is_current,
  description,
  display_order
) VALUES (
  'Nighan2 Labs Pvt. Ltd.',
  'Full Stack Development Intern',
  'Athani, India',
  '2026-01-01',
  NULL,
  1,
  JSON_ARRAY(
    'Gaining practical experience in frontend and backend development',
    'Working with different programming languages, databases and development technologies',
    'Completing practical assignments and projects',
    'Improving programming and problem-solving skills'
  ),
  1
);


-- -----------------------------------------------------------------------------
-- achievements
-- -----------------------------------------------------------------------------
INSERT INTO achievements (title, description, display_order)
VALUES
  (
    'Prize in Inter-college Quiz Competition',
    'Participated and secured a prize in an Inter-college Quiz Competition',
    1
  ),
  (
    '1st Prize in College-level Hackathon',
    'Secured 1st Prize in a college-level hackathon for a MERN-based Land Governance Platform',
    2
  );


-- =============================================================================
-- End of schema.sql
-- =============================================================================
