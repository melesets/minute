-- Seed data for Adare General Hospital Minute Book System

-- Create default admin user (Password: Admin@123)
-- bcrypt hash for Admin@123 is approximately $2a$10$X8... (using a generic hash for example purposes, replace with actual bcrypt hash in seed script if needed)
INSERT INTO users (id, username, email, password_hash, full_name, full_name_am, role, must_change_password)
VALUES (
    gen_random_uuid(),
    'admin',
    'admin@adarehospital.gov.et',
    '$2a$10$wE.v4LqR3aJQK28D6aZ39eu1yD/7.M0h3E3Q3N3/xGq2W9z6.B69y', -- Hash for Admin@123
    'System Administrator',
    'ስርዓት አስተዳዳሪ',
    'admin',
    false
) ON CONFLICT (username) DO NOTHING;

-- Create Service Units
INSERT INTO service_units (id, name, name_am, abbreviation, meeting_frequency) VALUES
    (gen_random_uuid(), 'NICU', 'የአራስ ሕፃናት ክፍል', 'NICU', 'daily'),
    (gen_random_uuid(), 'Pediatrics', 'ህጻናት ክፍል', 'PED', 'weekly'),
    (gen_random_uuid(), 'Medical Ward', 'የውስጥ ደዌ ክፍል', 'MED', 'weekly'),
    (gen_random_uuid(), 'Surgical Ward', 'ቀዶ ጥገና ክፍል', 'SURG', 'weekly'),
    (gen_random_uuid(), 'OB/GYN', 'ማህጸንና ጽንስ ክፍል', 'OBGYN', 'daily'),
    (gen_random_uuid(), 'Laboratory', 'ላቦራቶሪ ክፍል', 'LAB', 'biweekly'),
    (gen_random_uuid(), 'Pharmacy', 'ፋርማሲ ክፍል', 'PHARM', 'biweekly'),
    (gen_random_uuid(), 'Radiology', 'ራዲዮሎጂ ክፍል', 'RAD', 'biweekly'),
    (gen_random_uuid(), 'Quality Office', 'ጥራት ጽሕፈት ቤት', 'QO', 'monthly'),
    (gen_random_uuid(), 'Administration', 'አስተዳደር ክፍል', 'ADMIN', 'weekly'),
    (gen_random_uuid(), 'Emergency', 'ድንገተኛ ክፍል', 'ER', 'daily'),
    (gen_random_uuid(), 'ICU', 'ተኝቶ ህክምና ክፍል', 'ICU', 'daily');
