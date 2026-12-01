-- Permissions used by course-service and student-service that V2 never created.
INSERT INTO permissions (id, code, description, active, created_at)
SELECT gen_random_uuid(), v.code, v.descr, TRUE, NOW()
FROM (VALUES
    ('COURSE_READ',        'Read courses'),
    ('COURSE_CREATE',      'Create courses'),
    ('COURSE_UPDATE',      'Update courses'),
    ('COURSE_DELETE',      'Delete courses'),
    ('ENROLLMENT_READ',    'Read all enrollments'),
    ('ENROLLMENT_CANCEL',  'Cancel enrollments'),
    ('ENROLLMENT_MANAGE',  'Manage enrollments')
) AS v(code, descr)
WHERE NOT EXISTS (SELECT 1 FROM permissions p WHERE p.code = v.code);

-- ADMIN gets every permission.
INSERT INTO role_permissions (id, role_id, permission_id, assigned_at)
SELECT gen_random_uuid(), r.id, p.id, NOW()
FROM roles r CROSS JOIN permissions p
WHERE r.name = 'ADMIN'
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp
                  WHERE rp.role_id = r.id AND rp.permission_id = p.id);

-- STUDENT and TEACHER can read courses (student-service forwards the user's token to course-service).
INSERT INTO role_permissions (id, role_id, permission_id, assigned_at)
SELECT gen_random_uuid(), r.id, p.id, NOW()
FROM roles r JOIN permissions p ON p.code = 'COURSE_READ'
WHERE r.name IN ('STUDENT', 'TEACHER')
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp
                  WHERE rp.role_id = r.id AND rp.permission_id = p.id);

-- Admin account. Only created when ADMIN_PASSWORD_HASH is provided,
-- so no password is stored in the repository. Login email: admin@skillconnect.local
INSERT INTO users (id, email, password_hash, first_name, last_name, status, email_verified, created_at, updated_at)
SELECT gen_random_uuid(), 'admin@skillconnect.local', '${admin_password_hash}', 'Admin', 'User', 'ACTIVE', TRUE, NOW(), NOW()
WHERE '${admin_password_hash}' <> ''
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@skillconnect.local');

INSERT INTO user_roles (id, user_id, role_id, assigned_at)
SELECT gen_random_uuid(), u.id, r.id, NOW()
FROM users u JOIN roles r ON r.name = 'ADMIN'
WHERE u.email = 'admin@skillconnect.local'
  AND NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = r.id);
