-- Drop all tables in reverse dependency order (clean slate)
DROP TABLE IF EXISTS stall_reservations CASCADE;
DROP TABLE IF EXISTS exhibitions CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS student_follows CASCADE;
DROP TABLE IF EXISTS project_likes CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS refresh_tokens CASCADE;
DROP TABLE IF EXISTS otps CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- ============================================================
-- ROLES
-- ============================================================
CREATE TABLE roles (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- ============================================================
-- PERMISSIONS
-- ============================================================
CREATE TABLE permissions (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL
);

-- ============================================================
-- ROLE PERMISSIONS (many-to-many)
-- ============================================================
CREATE TABLE role_permissions (
    role_id       INT REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INT REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- ============================================================
-- USERS (Includes Assessment 2 Profile Requirements)
-- ============================================================
CREATE TABLE users (
    id                SERIAL PRIMARY KEY,
    email             VARCHAR(255) UNIQUE NOT NULL,
    username          VARCHAR(100) UNIQUE DEFAULT NULL,
    name              VARCHAR(255)        DEFAULT NULL,
    contact_number    VARCHAR(50)         DEFAULT NULL,
    organization_name VARCHAR(255)        DEFAULT NULL,
    avatar_url        VARCHAR(500)        DEFAULT NULL,
    google_id         VARCHAR(100) UNIQUE DEFAULT NULL,  -- NULL for password/OTP accounts
    password_hash     VARCHAR(255)       DEFAULT NULL,  -- NULL for Google-only accounts
    role_id           INT REFERENCES roles(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- OTPs (passwordless magic links)
-- ============================================================
CREATE TABLE otps (
    id         SERIAL PRIMARY KEY,
    email      VARCHAR(255) NOT NULL,
    code       VARCHAR(6)   NOT NULL,
    expires_at TIMESTAMPTZ  NOT NULL,
    used       BOOLEAN      DEFAULT FALSE,
    created_at TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- REFRESH TOKENS (supports DB-backed revocation)
-- ============================================================
CREATE TABLE refresh_tokens (
    id         SERIAL PRIMARY KEY,
    token      VARCHAR(500) UNIQUE NOT NULL,
    user_id    INT REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXHIBITIONS (Predefined exhibition list for stall reservation)
-- ============================================================
CREATE TABLE exhibitions (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    location    VARCHAR(255) DEFAULT 'Main Exhibition Center',
    start_date  DATE NOT NULL,
    end_date    DATE NOT NULL,
    status      VARCHAR(50) DEFAULT 'Upcoming',
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STALL RESERVATIONS (Assessment 2 Stall Reservation Requests)
-- ============================================================
CREATE TABLE stall_reservations (
    id                    SERIAL PRIMARY KEY,
    vendor_id             INT REFERENCES users(id) ON DELETE CASCADE,
    vendor_username       VARCHAR(255) NOT NULL,
    exhibition_name       VARCHAR(255) NOT NULL,
    reservation_date      DATE NOT NULL,
    stall_type            VARCHAR(100) NOT NULL, -- e.g. 'Standard', 'Premium', 'Corner Stall'
    preferred_stall_size  VARCHAR(100) NOT NULL, -- e.g. 'Small', 'Medium', 'Large'
    number_of_stalls      INT NOT NULL DEFAULT 1,
    business_category     VARCHAR(100) NOT NULL, -- e.g. 'Food & Beverage', 'Clothing', 'Electronics', 'Handicrafts', 'Services'
    special_requirements  TEXT DEFAULT NULL,
    status                VARCHAR(50) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Cancelled')),
    created_at            TIMESTAMPTZ DEFAULT NOW(),
    updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PROJECTS (Existing Showcase Projects)
-- ============================================================
CREATE TABLE projects (
    id            SERIAL PRIMARY KEY,
    title         VARCHAR(255) NOT NULL,
    description   TEXT         NOT NULL,
    thumbnail_url VARCHAR(500) DEFAULT NULL,
    visibility    VARCHAR(20)  DEFAULT 'private'
                               CHECK (visibility IN ('public', 'private', 'removed')),
    created_by    INT REFERENCES users(id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PROJECT LIKES
-- ============================================================
CREATE TABLE project_likes (
    id         SERIAL PRIMARY KEY,
    project_id INT REFERENCES projects(id) ON DELETE CASCADE,
    liked_by   INT REFERENCES users(id)    ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, liked_by)
);

-- ============================================================
-- STUDENT FOLLOWS
-- ============================================================
CREATE TABLE student_follows (
    id          SERIAL PRIMARY KEY,
    follower_id INT REFERENCES users(id) ON DELETE CASCADE,
    student_id  INT REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (follower_id, student_id)
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE notifications (
    id           SERIAL PRIMARY KEY,
    recipient_id INT REFERENCES users(id) ON DELETE CASCADE,
    type         VARCHAR(50) NOT NULL,
    actor_id     INT REFERENCES users(id) ON DELETE SET NULL,
    payload      JSONB        DEFAULT '{}',
    read         BOOLEAN      DEFAULT FALSE,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_projects_created_by ON projects(created_by);
CREATE INDEX idx_project_likes_project_id ON project_likes(project_id);
CREATE INDEX idx_project_likes_liked_by ON project_likes(liked_by);
CREATE INDEX idx_student_follows_student_id ON student_follows(student_id);
CREATE INDEX idx_student_follows_follower_id ON student_follows(follower_id);
CREATE INDEX idx_notifications_recipient_id ON notifications(recipient_id);
CREATE INDEX idx_stall_reservations_vendor_id ON stall_reservations(vendor_id);
CREATE INDEX idx_stall_reservations_status ON stall_reservations(status);

-- ============================================================
-- SEED: Roles
-- ============================================================
INSERT INTO roles (id, name) VALUES
    (1, 'exhibition_organizer'),
    (2, 'stall_vendor'),
    (3, 'admin'),
    (4, 'recruiter'),
    (5, 'student')
ON CONFLICT DO NOTHING;
SELECT setval('roles_id_seq', (SELECT MAX(id) FROM roles));

-- ============================================================
-- SEED: Permissions
-- ============================================================
INSERT INTO permissions (id, name) VALUES
    (1, 'projects:read'),
    (2, 'projects:create'),
    (3, 'projects:write'),
    (4, 'projects:like'),
    (5, 'users:follow'),
    (6, 'users:manage'),
    (7, 'projects:manage'),
    (8, 'reservations:create'),
    (9, 'reservations:read_own'),
    (10, 'reservations:manage_all')
ON CONFLICT DO NOTHING;
SELECT setval('permissions_id_seq', (SELECT MAX(id) FROM permissions));

-- ============================================================
-- SEED: Role → Permission mappings
-- ============================================================

-- Exhibition Organizer: All permissions + Manage All Reservations
INSERT INTO role_permissions (role_id, permission_id) VALUES
    (1,1),(1,2),(1,3),(1,4),(1,5),(1,6),(1,7),(1,8),(1,9),(1,10)
ON CONFLICT DO NOTHING;

-- Stall Vendor: Browse, Create Reservations, Read Own Reservations
INSERT INTO role_permissions (role_id, permission_id) VALUES
    (2,1),(2,8),(2,9)
ON CONFLICT DO NOTHING;

-- Admin: All permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
    (3,1),(3,2),(3,3),(3,4),(3,5),(3,6),(3,7),(3,8),(3,9),(3,10)
ON CONFLICT DO NOTHING;

-- Recruiter & Student: Standard browse permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
    (4,1),(4,4),(4,5),
    (5,1),(5,2),(5,3),(5,4)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SEED: Default Predefined Exhibitions
-- ============================================================
INSERT INTO exhibitions (name, description, location, start_date, end_date, status) VALUES
    ('Tech & Innovation Expo 2026', 'Premier exhibition showcasing software, AI, and smart hardware innovations.', 'Main Convention Hall A', '2026-09-15', '2026-09-18', 'Upcoming'),
    ('Global Food & Beverage Carnival 2026', 'International culinary, gourmet food, and beverage stalls showcase.', 'Outdoor Pavilion B', '2026-10-01', '2026-10-05', 'Upcoming'),
    ('Fashion, Handicrafts & Lifestyle Fair 2026', 'Handmade crafts, sustainable fashion, and lifestyle vendor exhibition.', 'Grand Exhibition Hall C', '2026-11-10', '2026-11-14', 'Upcoming'),
    ('Consumer Electronics & Home Expo 2026', 'Smart appliances, home decor, and consumer gadget stalls.', 'Exhibition Hall D', '2026-12-01', '2026-12-04', 'Upcoming')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- SEED: Default Dev Accounts (Password = "password123")
-- PBKDF2 salt:hash
-- ============================================================
INSERT INTO users (email, username, name, contact_number, organization_name, password_hash, role_id) VALUES
    ('organizer@eventhub.com', 'organizer_sarah', 'Sarah Jenkins', '+1 (555) 019-2831', 'EventHub Exhibitions Ltd.', '4ee5a882a176cb403986adbc3296c050:f65fd9978052b74a349456f507d7f134b87b8cf6c83953fd4a1d585c0503a73925b50bde3f32036e2324c770644546aa197e8f34b52374af99b8730212033939', 1),
    ('vendor@techsupplies.com', 'vendor_john', 'John Doe', '+1 (555) 014-9922', 'TechSupplies Inc.', '4ee5a882a176cb403986adbc3296c050:f65fd9978052b74a349456f507d7f134b87b8cf6c83953fd4a1d585c0503a73925b50bde3f32036e2324c770644546aa197e8f34b52374af99b8730212033939', 2),
    ('admin@school.com', 'admin_user', 'Admin System User', '+1 (555) 000-1111', 'Global Expo Admin', '4ee5a882a176cb403986adbc3296c050:f65fd9978052b74a349456f507d7f134b87b8cf6c83953fd4a1d585c0503a73925b50bde3f32036e2324c770644546aa197e8f34b52374af99b8730212033939', 3)
ON CONFLICT (email) DO NOTHING;

-- Seed initial sample stall reservation
INSERT INTO stall_reservations (vendor_id, vendor_username, exhibition_name, reservation_date, stall_type, preferred_stall_size, number_of_stalls, business_category, special_requirements, status)
VALUES
    (2, 'vendor_john', 'Tech & Innovation Expo 2026', '2026-09-16', 'Corner Stall', 'Large', 2, 'Electronics', 'Requires 3-phase high voltage electrical power outlet and high-speed Wi-Fi.', 'Approved')
ON CONFLICT DO NOTHING;
