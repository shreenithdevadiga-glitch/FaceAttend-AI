// FaceAttend AI - Mock Supabase Client and Database Seeder
// Simulates Auth, Storage, Realtime, and PostgreSQL operations in LocalStorage
// Made By Shreenith

class SupabaseMock {
  constructor() {
    this.storageKey = 'faceattend_db_state';
    this.authKey = 'faceattend_session';
    this.listeners = [];
    this.initDatabase();
  }

  // =========================================================
  // DATABASE INITIALIZATION & SEEDING
  // =========================================================
  initDatabase() {
    let state = localStorage.getItem(this.storageKey);
    if (!state) {
      state = this.generateSeedData();
      localStorage.setItem(this.storageKey, JSON.stringify(state));
    }
  }

  getDb() {
    return JSON.parse(localStorage.getItem(this.storageKey)) || {};
  }

  saveDb(db) {
    localStorage.setItem(this.storageKey, JSON.stringify(db));
    // Trigger realtime updates
    this.notifyRealtime();
  }

  // Realtime notification helper
  notifyRealtime() {
    this.listeners.forEach(cb => cb());
  }

  subscribe(callback) {
    this.listeners.push(callback);
    return {
      unsubscribe: () => {
        this.listeners = this.listeners.filter(cb => cb !== callback);
      }
    };
  }

  generateSeedData() {
    const db = {
      users: [],
      roles: [
        { id: 'r1', name: 'Super Admin' },
        { id: 'r2', name: 'College Admin' },
        { id: 'r3', name: 'Faculty' },
        { id: 'r4', name: 'Student' }
      ],
      user_roles: [],
      colleges: [
        { id: 'c1', name: 'Imperial University of Technology', code: 'IUT', address: 'Academic Ridge, Sector 12, Tech Hills' },
        { id: 'c2', name: 'Sterling School of Computing', code: 'SSC', address: 'Silicon Avenue, Block C, Innovation Park' }
      ],
      departments: [
        { id: 'd1', college_id: 'c1', name: 'Computer Science & Engineering', code: 'CSE' },
        { id: 'd2', college_id: 'c1', name: 'Electronics & Communication', code: 'ECE' },
        { id: 'd3', college_id: 'c2', name: 'Software Engineering', code: 'SWE' }
      ],
      courses: [
        { id: 'co1', department_id: 'd1', name: 'B.Tech Computer Science', code: 'BTech-CSE', duration_semesters: 8 },
        { id: 'co2', department_id: 'd1', name: 'M.Tech Artificial Intelligence', code: 'MTech-AI', duration_semesters: 4 },
        { id: 'co3', department_id: 'd2', name: 'B.Tech Microelectronics', code: 'BTech-ECE', duration_semesters: 8 }
      ],
      semesters: [
        { id: 'sem1', name: 'Semester 1' },
        { id: 'sem2', name: 'Semester 2' },
        { id: 'sem3', name: 'Semester 3' },
        { id: 'sem4', name: 'Semester 4' },
        { id: 'sem5', name: 'Semester 5' },
        { id: 'sem6', name: 'Semester 6' },
        { id: 'sem7', name: 'Semester 7' },
        { id: 'sem8', name: 'Semester 8' }
      ],
      sections: [
        { id: 'secA', name: 'Section A' },
        { id: 'secB', name: 'Section B' },
        { id: 'secC', name: 'Section C' }
      ],
      students: [],
      faculty: [],
      subjects: [
        { id: 'sub1', course_id: 'co1', name: 'Data Structures & Algorithms', code: 'CS-301', semester_id: 'sem3' },
        { id: 'sub2', course_id: 'co1', name: 'Database Management Systems', code: 'CS-302', semester_id: 'sem3' },
        { id: 'sub3', course_id: 'co1', name: 'Operating Systems', code: 'CS-303', semester_id: 'sem3' },
        { id: 'sub4', course_id: 'co1', name: 'Neural Networks & Deep Learning', code: 'CS-501', semester_id: 'sem5' }
      ],
      classrooms: [
        { id: 'room101', college_id: 'c1', name: 'Lecture Hall 101', building: 'Einstein Block', floor: '1st Floor', capacity: 60 },
        { id: 'room203', college_id: 'c1', name: 'CSE Computer Lab 3', building: 'Newton Tower', floor: '2nd Floor', capacity: 45 },
        { id: 'room302', college_id: 'c1', name: 'Seminar Hall B', building: 'Tesla Building', floor: '3rd Floor', capacity: 120 }
      ],
      cameras: [
        { id: 'cam1', classroom_id: 'room101', name: 'CCTV-LH101-Front', building: 'Einstein Block', floor: '1st Floor', rtsp_url: 'rtsp://192.168.10.151:554/stream1', status: 'Online', last_connected_time: '2026-07-02T19:00:00Z', is_enabled: true },
        { id: 'cam2', classroom_id: 'room203', name: 'CCTV-CLAB3-Back', building: 'Newton Tower', floor: '2nd Floor', rtsp_url: 'rtsp://192.168.10.152:554/stream1', status: 'Online', last_connected_time: '2026-07-02T19:05:00Z', is_enabled: true },
        { id: 'cam3', classroom_id: 'room302', name: 'CCTV-SEMB-Dome', building: 'Tesla Building', floor: '3rd Floor', rtsp_url: 'rtsp://192.168.10.153:554/stream1', status: 'Offline', last_connected_time: '2026-07-01T15:22:00Z', is_enabled: true },
        { id: 'cam4', classroom_id: null, name: 'CCTV-Main-Gate-1', building: 'Admin Block', floor: 'Ground Floor', rtsp_url: 'rtsp://192.168.10.100:554/stream1', status: 'Connecting', last_connected_time: '2026-07-02T18:45:00Z', is_enabled: false }
      ],
      timetable: [],
      attendance: [],
      attendance_logs: [],
      face_images: [],
      notifications: [],
      audit_logs: []
    };

    // Helper to generate UUIDs
    const guid = () => Math.random().toString(36).substring(2, 15);

    // Create 4 users for the roles
    const usersData = [
      { id: 'u_super', email: 'super@faceattend.com', full_name: 'Shreenith (Super)', phone_number: '+1 555-0100', profile_image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80' },
      { id: 'u_admin', email: 'admin@iut.edu', full_name: 'Dr. Arthur Sterling', phone_number: '+1 555-0200', profile_image_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80' },
      { id: 'u_fac1', email: 'sjenkins@iut.edu', full_name: 'Prof. Sarah Jenkins', phone_number: '+1 555-0301', profile_image_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80' },
      { id: 'u_fac2', email: 'aturing@iut.edu', full_name: 'Dr. Alan Turing', phone_number: '+1 555-0302', profile_image_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80' }
    ];

    // Add Students Users & Student profiles
    const studentProfiles = [
      { id: 'u_stud1', email: 'emma@iut.edu', name: 'Emma Watson', student_id: 'STU20240901', roll_number: 'CSE-24-001', gender: 'Female', dob: '2005-04-15' },
      { id: 'u_stud2', email: 'liam@iut.edu', name: 'Liam Neeson', student_id: 'STU20240902', roll_number: 'CSE-24-002', gender: 'Male', dob: '2004-11-22' },
      { id: 'u_stud3', email: 'sophia@iut.edu', name: 'Sophia Loren', student_id: 'STU20240903', roll_number: 'CSE-24-003', gender: 'Female', dob: '2005-09-03' },
      { id: 'u_stud4', email: 'alex@iut.edu', name: 'Alex Mercer', student_id: 'STU20240904', roll_number: 'CSE-24-004', gender: 'Other', dob: '2005-01-30' },
      { id: 'u_stud5', email: 'david@iut.edu', name: 'David Beckham', student_id: 'STU20240905', roll_number: 'CSE-24-005', gender: 'Male', dob: '2004-05-02' }
    ];

    // Seed Users
    usersData.forEach(u => db.users.push(u));
    studentProfiles.forEach(s => {
      db.users.push({
        id: s.id,
        email: s.email,
        full_name: s.name,
        phone_number: '+1 555-040' + s.roll_number.slice(-1),
        profile_image_url: s.gender === 'Female' 
          ? `https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80`
          : `https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80`
      });
    });

    // Seed User Roles mapping
    db.user_roles.push({ user_id: 'u_super', role_id: 'r1' });
    db.user_roles.push({ user_id: 'u_admin', role_id: 'r2' });
    db.user_roles.push({ user_id: 'u_fac1', role_id: 'r3' });
    db.user_roles.push({ user_id: 'u_fac2', role_id: 'r3' });
    db.user_roles.push({ user_id: 'u_stud1', role_id: 'r4' });
    db.user_roles.push({ user_id: 'u_stud2', role_id: 'r4' });
    db.user_roles.push({ user_id: 'u_stud3', role_id: 'r4' });
    db.user_roles.push({ user_id: 'u_stud4', role_id: 'r4' });
    db.user_roles.push({ user_id: 'u_stud5', role_id: 'r4' });

    // Seed Faculty Profiles
    db.faculty.push(
      { id: 'f1', user_id: 'u_fac1', employee_id: 'FAC2020081', department_id: 'd1', designation: 'Professor & HOD' },
      { id: 'f2', user_id: 'u_fac2', employee_id: 'FAC2021034', department_id: 'd1', designation: 'Assistant Professor' }
    );

    // Seed Students
    studentProfiles.forEach(s => {
      db.students.push({
        id: 'std_' + s.id.slice(2),
        user_id: s.id,
        student_id: s.student_id,
        roll_number: s.roll_number,
        department_id: 'd1',
        course_id: 'co1',
        semester_id: 'sem3',
        section_id: 'secA',
        academic_year: '2025-2026',
        gender: s.gender,
        date_of_birth: s.dob
      });
    });

    // Seed face images (5 per student)
    db.students.forEach(stud => {
      for (let i = 1; i <= 5; i++) {
        db.face_images.push({
          id: `face_${stud.id}_${i}`,
          student_id: stud.id,
          image_url: `https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80` // placeholder mock face
        });
      }
    });

    // Seed Timetable Lecture Schedules
    // Let's create classes for today, yesterday, and next days
    // Subjects: sub1 (Sarah Jenkins), sub2 (Sarah Jenkins), sub3 (Alan Turing), sub4 (Alan Turing)
    db.timetable.push(
      { id: 't1', subject_id: 'sub1', faculty_id: 'f1', classroom_id: 'room101', camera_id: 'cam1', day_of_week: 'Monday', start_time: '09:00', end_time: '10:30', academic_year: '2025-2026', semester_id: 'sem3', section_id: 'secA' },
      { id: 't2', subject_id: 'sub2', faculty_id: 'f1', classroom_id: 'room101', camera_id: 'cam1', day_of_week: 'Tuesday', start_time: '11:00', end_time: '12:30', academic_year: '2025-2026', semester_id: 'sem3', section_id: 'secA' },
      { id: 't3', subject_id: 'sub3', faculty_id: 'f2', classroom_id: 'room203', camera_id: 'cam2', day_of_week: 'Wednesday', start_time: '09:00', end_time: '10:30', academic_year: '2025-2026', semester_id: 'sem3', section_id: 'secA' },
      { id: 't4', subject_id: 'sub1', faculty_id: 'f1', classroom_id: 'room101', camera_id: 'cam1', day_of_week: 'Thursday', start_time: '09:00', end_time: '10:30', academic_year: '2025-2026', semester_id: 'sem3', section_id: 'secA' },
      { id: 't5', subject_id: 'sub4', faculty_id: 'f2', classroom_id: 'room203', camera_id: 'cam2', day_of_week: 'Friday', start_time: '14:00', end_time: '15:30', academic_year: '2025-2026', semester_id: 'sem3', section_id: 'secA' }
    );

    // Helper to get day name of a date
    const getDayName = (dateStr) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { weekday: 'long' });
    };

    // Seed Attendance records for past 30 days
    // Go backwards in time
    const today = new Date();
    const attendanceRecords = [];
    let attIdCounter = 1;

    for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - dayOffset);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = getDayName(dateStr);

      // Find timetables for this day
      const dailyTimetables = db.timetable.filter(t => t.day_of_week === dayName);

      if (dailyTimetables.length > 0) {
        dailyTimetables.forEach(t => {
          db.students.forEach(student => {
            // Roll dice for attendance
            // Emma (CSE-24-001) has 95% attendance
            // Liam has 85%
            // Sophia has 90%
            // Alex has 65% (will trigger Low Attendance Alert!)
            // David has 75%
            let roll = Math.random() * 100;
            let targetProb = 85;
            if (student.roll_number === 'CSE-24-001') targetProb = 96;
            if (student.roll_number === 'CSE-24-002') targetProb = 82;
            if (student.roll_number === 'CSE-24-003') targetProb = 90;
            if (student.roll_number === 'CSE-24-004') targetProb = 62;
            if (student.roll_number === 'CSE-24-005') targetProb = 73;

            let status = 'Present';
            let conf = (78 + Math.random() * 21).toFixed(2); // 78% to 99% confidence
            
            if (roll > targetProb) {
              // Absent or Late
              if (Math.random() > 0.5) {
                status = 'Absent';
                conf = 0.00;
              } else {
                status = 'Late';
                conf = (70 + Math.random() * 20).toFixed(2);
              }
            }

            // Don't log attendance for future hours of today
            if (dayOffset === 0) {
              const [hour, min] = t.start_time.split(':');
              const lecTime = new Date(d);
              lecTime.setHours(parseInt(hour), parseInt(min), 0);
              if (lecTime > today) return; // Skip seeding future lectures for today
            }

            attendanceRecords.push({
              id: `att_${attIdCounter++}`,
              student_id: student.id,
              timetable_id: t.id,
              date: dateStr,
              time: t.start_time,
              camera_id: t.camera_id,
              recognition_confidence: status === 'Absent' ? 0 : parseFloat(conf),
              status: status,
              created_at: `${dateStr}T${t.start_time}:12Z`
            });
          });
        });
      }
    }
    db.attendance = attendanceRecords;

    // Seed System notifications
    db.notifications.push(
      { id: 'n_1', user_id: 'u_admin', title: 'Camera Offline Alert', message: 'Camera CCTV-SEMB-Dome in Seminar Hall B went offline.', type: 'Camera Offline Alert', is_read: false, created_at: '2026-07-02T15:22:00Z' },
      { id: 'n_2', user_id: 'u_fac1', title: 'Low Attendance Alert', message: 'Student Alex Mercer (CSE-24-004) has dropped below 75% attendance in Data Structures & Algorithms.', type: 'Low Attendance Alert', is_read: false, created_at: '2026-07-02T10:00:00Z' },
      { id: 'n_3', user_id: 'u_stud1', title: 'Attendance Marked', message: 'Your attendance for Database Management Systems was marked automatically at 11:02 AM. Confidence: 94.2%', type: 'Attendance Marked', is_read: false, created_at: '2026-07-02T11:02:15Z' },
      { id: 'n_4', user_id: 'u_stud4', title: 'Low Attendance Warning', message: 'Your attendance is currently 64.3%. Please consult your academic advisor to avoid registration penalty.', type: 'Low Attendance Alert', is_read: false, created_at: '2026-07-02T10:05:00Z' }
    );

    // Seed general system audit logs
    db.audit_logs.push(
      { id: 'aud1', user_id: 'u_admin', action: 'CAMERA_UPDATE', details: 'Disabled camera CCTV-Main-Gate-1', ip_address: '192.168.1.45', created_at: '2026-07-02T18:45:00Z' },
      { id: 'aud2', user_id: 'u_fac1', action: 'ATTENDANCE_CORRECTED', details: 'Changed status of Emma Watson for DBMS on 2026-07-01 from Absent to Present', ip_address: '192.168.1.88', created_at: '2026-07-02T09:12:00Z' },
      { id: 'aud3', user_id: 'u_admin', action: 'STUDENT_ADMISSION', details: 'Admitted new student David Beckham', ip_address: '192.168.1.45', created_at: '2026-06-25T14:30:00Z' }
    );

    return db;
  }

  // =========================================================
  // AUTH API
  // =========================================================
  auth = {
    signInWithPassword: async ({ email, password }) => {
      const db = this.getDb();
      const user = db.users.find(u => u.email === email);
      if (!user) {
        return { data: null, error: { message: 'Invalid login credentials' } };
      }

      // Check role mapping
      const mapping = db.user_roles.find(ur => ur.user_id === user.id);
      const role = mapping ? db.roles.find(r => r.id === mapping.role_id) : null;

      const session = {
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          phone_number: user.phone_number,
          profile_image_url: user.profile_image_url,
          role: role ? role.name : 'Student'
        }
      };

      localStorage.setItem(this.authKey, JSON.stringify(session));
      return { data: session, error: null };
    },

    signOut: async () => {
      localStorage.removeItem(this.authKey);
      return { error: null };
    },

    getUser: () => {
      const session = localStorage.getItem(this.authKey);
      return session ? JSON.parse(session).user : null;
    },

    getSession: () => {
      const session = localStorage.getItem(this.authKey);
      return session ? JSON.parse(session) : null;
    }
  };

  // =========================================================
  // STORAGE API
  // =========================================================
  storage = {
    from: (bucket) => ({
      upload: async (path, base64OrBlob) => {
        // Mock upload: Save into db.face_images structure
        // Since we are running in browser, we can convert files to local data URLs and save them.
        return { data: { path }, error: null };
      },
      getPublicUrl: (path) => {
        // Return dummy image placeholder or the stored URL
        return { data: { publicUrl: path } };
      }
    })
  };

  // =========================================================
  // FLUENT QUERY BUILDER FOR DATABASE
  // =========================================================
  from(table) {
    const self = this;
    const db = this.getDb();
    let data = db[table] ? [...db[table]] : [];

    return {
      select: function(columns = '*') {
        // Check if there are join requests, e.g. "*, students(*)"
        // For our high fidelity mockup, we will resolve relationships directly in the getter methods below.
        this.selectColumns = columns;
        return this;
      },

      eq: function(column, value) {
        data = data.filter(item => item[column] === value);
        return this;
      },

      in: function(column, values) {
        data = data.filter(item => values.includes(item[column]));
        return this;
      },

      order: function(column, { ascending = true } = {}) {
        data.sort((a, b) => {
          let valA = a[column];
          let valB = b[column];
          if (typeof valA === 'string') {
            return ascending ? valA.localeCompare(valB) : valB.localeCompare(valA);
          }
          return ascending ? valA - valB : valB - valA;
        });
        return this;
      },

      insert: async function(records) {
        const currentDb = self.getDb();
        const rows = Array.isArray(records) ? records : [records];
        
        const added = [];
        rows.forEach(r => {
          const newRecord = { 
            id: r.id || 'id_' + Math.random().toString(36).substring(2, 11),
            created_at: new Date().toISOString(),
            ...r 
          };
          currentDb[table].push(newRecord);
          added.push(newRecord);
        });

        self.saveDb(currentDb);
        return { data: added, error: null };
      },

      update: async function(updates) {
        const currentDb = self.getDb();
        const recordsToUpdate = data.map(d => d.id);

        currentDb[table] = currentDb[table].map(item => {
          if (recordsToUpdate.includes(item.id)) {
            return { ...item, ...updates };
          }
          return item;
        });

        self.saveDb(currentDb);
        return { data: currentDb[table].filter(item => recordsToUpdate.includes(item.id)), error: null };
      },

      delete: async function() {
        const currentDb = self.getDb();
        const recordsToDelete = data.map(d => d.id);

        currentDb[table] = currentDb[table].filter(item => !recordsToDelete.includes(item.id));
        self.saveDb(currentDb);
        return { data: null, error: null };
      },

      // Executing queries returning arrays
      then: function(resolve) {
        // Resolve nested tables based on our tables list
        const dbState = self.getDb();
        const resolvedData = data.map(item => {
          const copy = { ...item };

          // Join students details
          if (table === 'students') {
            const user = dbState.users.find(u => u.id === copy.user_id);
            const dept = dbState.departments.find(d => d.id === copy.department_id);
            const course = dbState.courses.find(c => c.id === copy.course_id);
            const sem = dbState.semesters.find(s => s.id === copy.semester_id);
            const sec = dbState.sections.find(s => s.id === copy.section_id);
            
            copy.users = user || {};
            copy.departments = dept || {};
            copy.courses = course || {};
            copy.semesters = sem || {};
            copy.sections = sec || {};
          }

          // Join faculty details
          if (table === 'faculty') {
            const user = dbState.users.find(u => u.id === copy.user_id);
            const dept = dbState.departments.find(d => d.id === copy.department_id);
            copy.users = user || {};
            copy.departments = dept || {};
          }

          // Join cameras details
          if (table === 'cameras') {
            const room = dbState.classrooms.find(r => r.id === copy.classroom_id);
            copy.classrooms = room || null;
          }

          // Join timetable details
          if (table === 'timetable') {
            const subj = dbState.subjects.find(s => s.id === copy.subject_id);
            const fac = dbState.faculty.find(f => f.id === copy.faculty_id);
            const facUser = fac ? dbState.users.find(u => u.id === fac.user_id) : null;
            const room = dbState.classrooms.find(r => r.id === copy.classroom_id);
            const cam = dbState.cameras.find(c => c.id === copy.camera_id);
            const sem = dbState.semesters.find(s => s.id === copy.semester_id);
            const sec = dbState.sections.find(s => s.id === copy.section_id);

            copy.subjects = subj || {};
            copy.faculty = fac ? { ...fac, users: facUser || {} } : {};
            copy.classrooms = room || {};
            copy.cameras = cam || {};
            copy.semesters = sem || {};
            copy.sections = sec || {};
          }

          // Join attendance details
          if (table === 'attendance') {
            const stud = dbState.students.find(s => s.id === copy.student_id);
            const studUser = stud ? dbState.users.find(u => u.id === stud.user_id) : null;
            const studDept = stud ? dbState.departments.find(d => d.id === stud.department_id) : null;
            const studCourse = stud ? dbState.courses.find(c => c.id === stud.course_id) : null;
            const studSem = stud ? dbState.semesters.find(s => s.id === stud.semester_id) : null;
            const studSec = stud ? dbState.sections.find(s => s.id === stud.section_id) : null;

            const t = dbState.timetable.find(time => time.id === copy.timetable_id);
            const subj = t ? dbState.subjects.find(s => s.id === t.subject_id) : null;
            const fac = t ? dbState.faculty.find(f => f.id === t.faculty_id) : null;
            const facUser = fac ? dbState.users.find(u => u.id === fac.user_id) : null;
            const room = t ? dbState.classrooms.find(r => r.id === t.classroom_id) : null;
            const cam = copy.camera_id ? dbState.cameras.find(c => c.id === copy.camera_id) : null;

            copy.students = stud ? { ...stud, users: studUser || {}, departments: studDept || {}, courses: studCourse || {}, semesters: studSem || {}, sections: studSec || {} } : {};
            copy.timetable = t ? { ...t, subjects: subj || {}, faculty: fac ? { ...fac, users: facUser || {} } : {}, classrooms: room || {}, cameras: cam || {} } : {};
            copy.cameras = cam || {};
          }

          // Join attendance logs
          if (table === 'attendance_logs') {
            const user = dbState.users.find(u => u.id === copy.updated_by_user_id);
            copy.users = user || {};
          }

          // Join notifications
          if (table === 'notifications') {
            const user = dbState.users.find(u => u.id === copy.user_id);
            copy.users = user || {};
          }

          return copy;
        });

        resolve({ data: resolvedData, error: null });
      },

      single: function() {
        return {
          then: (resolve) => {
            this.then(({ data }) => {
              resolve({ data: data.length > 0 ? data[0] : null, error: data.length > 0 ? null : { message: 'No rows found' } });
            });
          }
        };
      }
    };
  }
}

// Export singleton instance
const supabase = new SupabaseMock();
window.supabase = supabase; // Make available globally
