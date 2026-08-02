-- ENUMs
CREATE TYPE user_role AS ENUM ('admin', 'unit_head', 'secretary', 'viewer');
CREATE TYPE meeting_frequency AS ENUM ('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'custom');
CREATE TYPE meeting_status AS ENUM ('draft', 'in_progress', 'completed', 'signed');
CREATE TYPE action_status AS ENUM ('pending', 'in_progress', 'completed', 'overdue');
CREATE TYPE signature_type AS ENUM ('chairperson', 'secretary');

-- 1. users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    full_name_am VARCHAR(255),
    role user_role NOT NULL,
    service_unit_id UUID, -- Added FK constraint later or below if table exists
    must_change_password BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. service_units
CREATE TABLE service_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    name_am VARCHAR(255),
    abbreviation VARCHAR(50),
    meeting_frequency meeting_frequency NOT NULL,
    custom_schedule JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add FK for users.service_unit_id
ALTER TABLE users ADD CONSTRAINT fk_users_service_unit FOREIGN KEY (service_unit_id) REFERENCES service_units(id) ON DELETE SET NULL;

-- 3. meetings
CREATE TABLE meetings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_unit_id UUID NOT NULL REFERENCES service_units(id) ON DELETE CASCADE,
    meeting_type VARCHAR(255) NOT NULL,
    meeting_type_am VARCHAR(255),
    date DATE NOT NULL,
    time_start TIME NOT NULL,
    time_end TIME NOT NULL,
    venue VARCHAR(255),
    venue_am VARCHAR(255),
    chairperson_id UUID REFERENCES users(id) ON DELETE SET NULL,
    secretary_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status meeting_status DEFAULT 'draft',
    page_number INT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- 4. participants
CREATE TABLE participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    name_am VARCHAR(255),
    title VARCHAR(255),
    is_present BOOLEAN DEFAULT true
);

-- 5. minute_entries
CREATE TABLE minute_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    order_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. action_items
CREATE TABLE action_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    issue TEXT NOT NULL,
    issue_am TEXT,
    decision TEXT NOT NULL,
    decision_am TEXT,
    responsible_person VARCHAR(255),
    responsible_person_am VARCHAR(255),
    due_date DATE,
    status action_status DEFAULT 'pending',
    order_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. audio_files
CREATE TABLE audio_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    file_size BIGINT,
    duration_seconds FLOAT,
    format VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. transcription_segments
CREATE TABLE transcription_segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    audio_file_id UUID REFERENCES audio_files(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    start_time FLOAT,
    end_time FLOAT,
    confidence FLOAT,
    speaker_label VARCHAR(50),
    is_final BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. signatures
CREATE TABLE signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    signature_type signature_type NOT NULL,
    signature_data TEXT NOT NULL,
    signed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. audit_log
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    entity_type VARCHAR(255) NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_meetings_service_unit_id ON meetings(service_unit_id);
CREATE INDEX idx_meetings_date ON meetings(date);
CREATE INDEX idx_meetings_status ON meetings(status);
CREATE INDEX idx_participants_meeting_id ON participants(meeting_id);
CREATE INDEX idx_minute_entries_meeting_id ON minute_entries(meeting_id);
CREATE INDEX idx_action_items_meeting_id ON action_items(meeting_id);
CREATE INDEX idx_action_items_status ON action_items(status);
CREATE INDEX idx_signatures_meeting_id ON signatures(meeting_id);
CREATE INDEX idx_audit_log_entity_id ON audit_log(entity_id);
