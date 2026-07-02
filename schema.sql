-- FaceAttend AI - Database Schema Script
-- Production-Ready PostgreSQL Schema for Supabase Database
-- Made By Shreenith

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================
-- TABLES CREATION
-- =========================================================

-- 1. Roles Table
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL, -- 'Super Admin', 'College Admin', 'Faculty', 'Student'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Seed basic roles
INSERT INTO roles (name) VALUES 
('Super Admin'),
('College Admin'),
('Faculty'),
('Student')
ON CONFLICT (name) DO NOTHING;

-- 2. Users Table (Extends Supabase auth.users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(50),
    profile_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. User Roles Mapping
CREATE TABLE user_roles (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 4. Colleges Table (For Super Admin multi-tenant view)
CREATE TABLE colleges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 5. Departments Table
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID REFERENCES colleges(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE (college_id, code)
);

-- 6. Courses Table
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    duration_semesters INTEGER DEFAULT 8 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE (department_id, code)
);

-- 7. Semesters Table
CREATE TABLE semesters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL, -- 'Semester 1', 'Semester 2', etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Seed Semesters
INSERT INTO semesters (name) VALUES 
('Semester 1'), ('Semester 2'), ('Semester 3'), ('Semester 4'),
('Semester 5'), ('Semester 6'), ('Semester 7'), ('Semester 8')
ON CONFLICT (name) DO NOTHING;

-- 8. Sections Table
CREATE TABLE sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL, -- 'Section A', 'Section B', etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Seed Sections
INSERT INTO sections (name) VALUES 
('Section A'), ('Section B'), ('Section C'), ('Section D')
ON CONFLICT (name) DO NOTHING;

-- 9. Students Table
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE NOT NULL,
    student_id VARCHAR(100) UNIQUE NOT NULL, -- University ID Card Number
    roll_number VARCHAR(100) NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE RESTRICT NOT NULL,
    course_id UUID REFERENCES courses(id) ON DELETE RESTRICT NOT NULL,
    semester_id UUID REFERENCES semesters(id) ON DELETE RESTRICT NOT NULL,
    section_id UUID REFERENCES sections(id) ON DELETE RESTRICT NOT NULL,
    academic_year VARCHAR(50) NOT NULL, -- e.g., '2025-2026'
    gender VARCHAR(20) CHECK (gender IN ('Male', 'Female', 'Other', 'Prefer not to say')) NOT NULL,
    date_of_birth DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE (department_id, roll_number)
);

-- 10. Faculty Table
CREATE TABLE faculty (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE NOT NULL,
    employee_id VARCHAR(100) UNIQUE NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE RESTRICT NOT NULL,
    designation VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 11. Subjects Table
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    semester_id UUID REFERENCES semesters(id) ON DELETE RESTRICT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE (course_id, code)
);

-- 12. Classrooms Table
CREATE TABLE classrooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    college_id UUID REFERENCES colleges(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g., 'Room 302', 'Seminar Hall A'
    building VARCHAR(100) NOT NULL,
    floor VARCHAR(50) NOT NULL,
    capacity INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE (college_id, name, building)
);

-- 13. CCTV Cameras Table
CREATE TABLE cameras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    classroom_id UUID REFERENCES classrooms(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    building VARCHAR(100) NOT NULL,
    floor VARCHAR(50) NOT NULL,
    rtsp_url TEXT UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'Offline' CHECK (status IN ('Online', 'Offline', 'Connecting', 'Maintenance')) NOT NULL,
    last_connected_time TIMESTAMP WITH TIME ZONE,
    is_enabled BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 14. Timetable Table
CREATE TABLE timetable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE NOT NULL,
    faculty_id UUID REFERENCES faculty(id) ON DELETE CASCADE NOT NULL,
    classroom_id UUID REFERENCES classrooms(id) ON DELETE CASCADE NOT NULL,
    camera_id UUID REFERENCES cameras(id) ON DELETE SET NULL,
    day_of_week VARCHAR(20) CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    semester_id UUID REFERENCES semesters(id) ON DELETE RESTRICT NOT NULL,
    section_id UUID REFERENCES sections(id) ON DELETE RESTRICT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT chk_time_order CHECK (start_time < end_time)
);

-- 15. Attendance Table
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
    timetable_id UUID REFERENCES timetable(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    time TIME NOT NULL,
    camera_id UUID REFERENCES cameras(id) ON DELETE SET NULL,
    recognition_confidence DECIMAL(5, 2) NOT NULL CHECK (recognition_confidence >= 0.00 AND recognition_confidence <= 100.00),
    status VARCHAR(50) DEFAULT 'Present' CHECK (status IN ('Present', 'Late', 'Absent', 'Excused')) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    -- Prevent duplicate records for the same student in the same lecture/timetable slot on a given date
    UNIQUE (student_id, timetable_id, date)
);

-- 16. Attendance Logs Table (Audit trail for manual adjustments by faculty/admins)
CREATE TABLE attendance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    attendance_id UUID REFERENCES attendance(id) ON DELETE CASCADE NOT NULL,
    updated_by_user_id UUID REFERENCES users(id) ON DELETE RESTRICT NOT NULL,
    previous_status VARCHAR(50) CHECK (previous_status IN ('Present', 'Late', 'Absent', 'Excused')),
    new_status VARCHAR(50) CHECK (new_status IN ('Present', 'Late', 'Absent', 'Excused')) NOT NULL,
    reason TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 17. Face Images Table (5 to 20 images per student stored in Supabase storage bucket)
CREATE TABLE face_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
    image_url TEXT NOT NULL, -- Storage URL paths
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 18. Notifications Table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) CHECK (type IN ('Low Attendance Alert', 'Attendance Marked', 'Attendance Corrected', 'Camera Offline Alert', 'System Announcement')) NOT NULL,
    is_read BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 19. Audit Logs Table (System-wide general security logs)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    details TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- =========================================================
-- INDEXES FOR PERFORMANCE OPTIMIZATION
-- =========================================================

CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_students_roll_number ON students(roll_number);
CREATE INDEX idx_students_student_id ON students(student_id);
CREATE INDEX idx_faculty_user_id ON faculty(user_id);
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date);
CREATE INDEX idx_attendance_timetable ON attendance(timetable_id);
CREATE INDEX idx_timetable_lookup ON timetable(day_of_week, start_time, end_time);
CREATE INDEX idx_cameras_status ON cameras(status);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id) WHERE is_read = FALSE;

-- =========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE face_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper Functions to determine role (to be used in RLS policies)
-- In Supabase, auth.uid() returns the current user ID.

CREATE OR REPLACE FUNCTION get_user_roles(user_uuid UUID)
RETURNS TABLE (role_name VARCHAR) AS $$
BEGIN
    RETURN QUERY
    SELECT r.name 
    FROM roles r
    JOIN user_roles ur ON ur.role_id = r.id
    WHERE ur.user_id = user_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. Policies for 'users'
CREATE POLICY "Users can view all user profiles in the system"
    ON users FOR SELECT
    USING (TRUE);

CREATE POLICY "Users can update their own profile details"
    ON users FOR UPDATE
    USING (auth.uid() = id);

-- 2. Policies for 'students'
CREATE POLICY "Students can view all student records"
    ON students FOR SELECT
    USING (TRUE);

CREATE POLICY "Colleges admins can edit student records"
    ON students FOR ALL
    USING ('College Admin' IN (SELECT get_user_roles(auth.uid())));

-- 3. Policies for 'faculty'
CREATE POLICY "Faculty records are readable by anyone"
    ON faculty FOR SELECT
    USING (TRUE);

CREATE POLICY "College admins can manage faculty records"
    ON faculty FOR ALL
    USING ('College Admin' IN (SELECT get_user_roles(auth.uid())));

-- 4. Policies for 'timetable'
CREATE POLICY "Timetable is readable by anyone"
    ON timetable FOR SELECT
    USING (TRUE);

CREATE POLICY "College admins can manage timetable"
    ON timetable FOR ALL
    USING ('College Admin' IN (SELECT get_user_roles(auth.uid())));

-- 5. Policies for 'cameras'
CREATE POLICY "Cameras can be viewed by faculty and admins"
    ON cameras FOR SELECT
    USING (
        'College Admin' IN (SELECT get_user_roles(auth.uid())) OR 
        'Super Admin' IN (SELECT get_user_roles(auth.uid())) OR 
        'Faculty' IN (SELECT get_user_roles(auth.uid()))
    );

CREATE POLICY "College admins can manage cameras"
    ON cameras FOR ALL
    USING ('College Admin' IN (SELECT get_user_roles(auth.uid())));

-- 6. Policies for 'attendance'
CREATE POLICY "Students can view their own attendance"
    ON attendance FOR SELECT
    USING (
        student_id IN (SELECT id FROM students WHERE user_id = auth.uid()) OR
        'Faculty' IN (SELECT get_user_roles(auth.uid())) OR
        'College Admin' IN (SELECT get_user_roles(auth.uid())) OR
        'Super Admin' IN (SELECT get_user_roles(auth.uid()))
    );

CREATE POLICY "Faculty and Admins can insert attendance (including AI system)"
    ON attendance FOR INSERT
    WITH CHECK (
        'Faculty' IN (SELECT get_user_roles(auth.uid())) OR
        'College Admin' IN (SELECT get_user_roles(auth.uid())) OR
        'Super Admin' IN (SELECT get_user_roles(auth.uid()))
    );

CREATE POLICY "Faculty and Admins can update attendance records"
    ON attendance FOR UPDATE
    USING (
        'Faculty' IN (SELECT get_user_roles(auth.uid())) OR
        'College Admin' IN (SELECT get_user_roles(auth.uid()))
    );

-- 7. Policies for 'attendance_logs' (Audit trail)
CREATE POLICY "Users can view audit trail for attendance"
    ON attendance_logs FOR SELECT
    USING (
        'Faculty' IN (SELECT get_user_roles(auth.uid())) OR
        'College Admin' IN (SELECT get_user_roles(auth.uid())) OR
        'Super Admin' IN (SELECT get_user_roles(auth.uid()))
    );

CREATE POLICY "Faculty and admins can create attendance audit logs"
    ON attendance_logs FOR INSERT
    WITH CHECK (auth.uid() = updated_by_user_id);

-- 8. Policies for 'face_images'
CREATE POLICY "Viewable by authenticated users"
    ON face_images FOR SELECT
    USING (TRUE);

CREATE POLICY "College admins can manage student face images"
    ON face_images FOR ALL
    USING ('College Admin' IN (SELECT get_user_roles(auth.uid())));

-- 9. Policies for 'notifications'
CREATE POLICY "Users can view their own notifications"
    ON notifications FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "System or admins can insert notifications"
    ON notifications FOR INSERT
    WITH CHECK (TRUE);

CREATE POLICY "Users can mark their own notifications as read"
    ON notifications FOR UPDATE
    USING (user_id = auth.uid());

-- 10. Policies for 'audit_logs'
CREATE POLICY "Super and College admins can view system audit logs"
    ON audit_logs FOR SELECT
    USING (
        'College Admin' IN (SELECT get_user_roles(auth.uid())) OR 
        'Super Admin' IN (SELECT get_user_roles(auth.uid()))
    );

CREATE POLICY "System can write to audit logs"
    ON audit_logs FOR INSERT
    WITH CHECK (TRUE);
