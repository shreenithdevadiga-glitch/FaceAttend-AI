// FaceAttend AI - Core Application Controller (SPA Router & Dashboard Logic)
// Made By Shreenith

(function() {
  // Global Application State
  const state = {
    currentRole: 'Super Admin', // Active workspace role: Super Admin, College Admin, Faculty, Student
    activeView: 'dashboard',   // Current sub-view in the sidebar
    currentUser: null,          // Active user details
    filters: {
      date: '',
      department: '',
      semester: '',
      section: '',
      subject: '',
      studentSearch: ''
    },
    studentsPagination: { currentPage: 1, itemsPerPage: 5 },
    attendancePagination: { currentPage: 1, itemsPerPage: 10 },
    selectedStudentProfile: null // Active profile modal target
  };

  // Cache DOM nodes or identifiers
  let activeRealtimeChannel = null;

  // Initialize Application
  function init() {
    setupAuthSession();
    renderSidebar();
    renderAppHeader();
    renderView();
    setupGlobalEvents();
    setupRealtimeListener();
    showToast('FaceAttend AI Initialized', 'success');
  }

  // Setup initial mock authentication session
  function setupAuthSession() {
    const session = supabase.auth.getSession();
    if (session) {
      state.currentUser = session.user;
      state.currentRole = session.user.role;
    } else {
      // Login with Super Admin as default fallback for interactive demo
      supabase.auth.signInWithPassword({ email: 'super@faceattend.com' })
        .then(({ data }) => {
          state.currentUser = data.user;
          state.currentRole = data.user.role;
        });
    }
  }

  // Set up realtime sync so simulator events immediately update stats
  function setupRealtimeListener() {
    if (activeRealtimeChannel) {
      activeRealtimeChannel.unsubscribe();
    }
    activeRealtimeChannel = supabase.subscribe(() => {
      // Re-render the current view if we are on a page that relies on dynamic data
      if (['dashboard', 'attendance', 'cameras', 'reports'].includes(state.activeView)) {
        renderView();
      }
      renderAppHeader(); // Refresh notification badge
    });
  }

  // =========================================================
  // VIEW ROUTING & RENDERING ENGINE
  // =========================================================
  function renderView() {
    const contentBody = document.getElementById('content-body');
    if (!contentBody) return;

    // Clear contents
    contentBody.innerHTML = '';

    // Route views based on active role & sidebar selection
    const view = state.activeView;
    const role = state.currentRole;

    if (view === 'dashboard') {
      if (role === 'Super Admin') renderSuperAdminDashboard(contentBody);
      else if (role === 'College Admin') renderCollegeAdminDashboard(contentBody);
      else if (role === 'Faculty') renderFacultyDashboard(contentBody);
      else if (role === 'Student') renderStudentDashboard(contentBody);
    } 
    else if (view === 'students' && (role === 'Super Admin' || role === 'College Admin')) {
      renderStudentsManagement(contentBody);
    } 
    else if (view === 'cameras' && (role === 'Super Admin' || role === 'College Admin')) {
      renderCamerasManagement(contentBody);
    } 
    else if (view === 'timetable' && (role === 'Super Admin' || role === 'College Admin')) {
      renderTimetableManagement(contentBody);
    }
    else if (view === 'attendance' && (role === 'Faculty' || role === 'College Admin' || role === 'Super Admin')) {
      renderAttendanceList(contentBody);
    }
    else if (view === 'reports') {
      renderReportsView(contentBody);
    }
    else if (view === 'notifications') {
      renderNotificationsView(contentBody);
    }
    else if (view === 'simulator') {
      renderCctvSimulator(contentBody);
    }
    else if (view === 'profile' && role === 'Student') {
      renderStudentProfileUpdate(contentBody);
    }
    else {
      // Fallback
      contentBody.innerHTML = `<div class="empty-state"><i data-lucide="alert-triangle"></i><h3>Access Restrained</h3><p>Your active role does not have authorization to view this panel.</p></div>`;
    }

    // Refresh icons
    lucide.createIcons();
  }

  // =========================================================
  // APP LAYOUT SHELL (SIDEBAR & HEADER)
  // =========================================================
  function renderSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const role = state.currentRole;
    let menuHtml = '';

    // Define menus based on Roles
    const commonMenus = `
      <li class="menu-item ${state.activeView === 'dashboard' ? 'active' : ''}" data-view="dashboard">
        <i data-lucide="layout-dashboard"></i> Dashboard
      </li>
    `;

    let roleMenus = '';
    if (role === 'Super Admin') {
      roleMenus = `
        <li class="menu-item ${state.activeView === 'students' ? 'active' : ''}" data-view="students">
          <i data-lucide="users"></i> Student Admission
        </li>
        <li class="menu-item ${state.activeView === 'cameras' ? 'active' : ''}" data-view="cameras">
          <i data-lucide="video"></i> CCTV Cameras
        </li>
        <li class="menu-item ${state.activeView === 'timetable' ? 'active' : ''}" data-view="timetable">
          <i data-lucide="calendar"></i> Schedules
        </li>
        <li class="menu-item ${state.activeView === 'attendance' ? 'active' : ''}" data-view="attendance">
          <i data-lucide="check-square"></i> Attendance
        </li>
      `;
    } 
    else if (role === 'College Admin') {
      roleMenus = `
        <li class="menu-item ${state.activeView === 'students' ? 'active' : ''}" data-view="students">
          <i data-lucide="user-plus"></i> Admissions
        </li>
        <li class="menu-item ${state.activeView === 'cameras' ? 'active' : ''}" data-view="cameras">
          <i data-lucide="video"></i> Cameras CCTV
        </li>
        <li class="menu-item ${state.activeView === 'timetable' ? 'active' : ''}" data-view="timetable">
          <i data-lucide="calendar"></i> Timetables
        </li>
        <li class="menu-item ${state.activeView === 'attendance' ? 'active' : ''}" data-view="attendance">
          <i data-lucide="check-square"></i> Daily Log
        </li>
      `;
    } 
    else if (role === 'Faculty') {
      roleMenus = `
        <li class="menu-item ${state.activeView === 'attendance' ? 'active' : ''}" data-view="attendance">
          <i data-lucide="clipboard-list"></i> Track Attendance
        </li>
      `;
    } 
    else if (role === 'Student') {
      roleMenus = `
        <li class="menu-item ${state.activeView === 'profile' ? 'active' : ''}" data-view="profile">
          <i data-lucide="user"></i> Update Profile
        </li>
      `;
    }

    const reportAndSimMenu = `
      <li class="menu-item ${state.activeView === 'reports' ? 'active' : ''}" data-view="reports">
        <i data-lucide="file-bar-chart"></i> Reports
      </li>
      <li class="menu-item ${state.activeView === 'simulator' ? 'active' : ''}" data-view="simulator" style="border: 1px dashed var(--gold-primary); margin-top: 15px; border-radius: var(--radius-md);">
        <i data-lucide="cpu" style="color: var(--gold-primary)"></i> AI CCTV Simulator
      </li>
    `;

    sidebar.innerHTML = `
      <div class="sidebar-logo">
        <div class="logo-icon">FA</div>
        <div class="logo-text">FaceAttend <span>AI</span></div>
      </div>
      <ul class="sidebar-menu">
        ${commonMenus}
        ${roleMenus}
        ${reportAndSimMenu}
      </ul>
      <div class="sidebar-footer">
        <p>Made By Shreenith</p>
        <p style="font-size:0.7rem; margin-top:4px;">v1.0.0 (Enterprise)</p>
      </div>
    `;

    // Attach Click Handlers to menu items
    const menuItems = sidebar.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
      item.addEventListener('click', () => {
        state.activeView = item.getAttribute('data-view');
        renderSidebar();
        renderView();
        // Close mobile drawer if open
        sidebar.classList.remove('mobile-open');
      });
    });

    lucide.createIcons();
  }

  function renderAppHeader() {
    const header = document.getElementById('app-header');
    if (!header) return;

    const unreadCount = getNotifications().filter(n => !n.is_read).length;

    header.innerHTML = `
      <div style="display: flex; align-items: center;">
        <button class="sidebar-toggle-btn" id="sidebar-toggle">
          <i data-lucide="menu"></i>
        </button>
        <div class="header-search">
          <i data-lucide="search"></i>
          <input type="text" placeholder="Global system search..." id="global-search-input">
        </div>
      </div>
      <div class="header-actions">
        <button class="notify-bell" id="bell-btn">
          <i data-lucide="bell"></i>
          ${unreadCount > 0 ? '<span class="badge-dot"></span>' : ''}
        </button>
        <div class="user-profile-badge">
          <img src="${state.currentUser?.profile_image_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde'}" class="user-avatar" alt="Avatar">
          <div class="user-info">
            <span class="user-name">${state.currentUser?.full_name || 'Shreenith'}</span>
            <span class="user-role-label">${state.currentRole}</span>
          </div>
        </div>
      </div>
    `;

    // Event hooks
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('mobile-open');
    });

    document.getElementById('bell-btn').addEventListener('click', () => {
      state.activeView = 'notifications';
      renderSidebar();
      renderView();
    });

    // Setup global search handling
    const searchInput = document.getElementById('global-search-input');
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query) {
          showToast(`Searching database for: "${query}"`, 'info');
          // Navigate to respective pages based on match or filters
          if (state.currentRole === 'Faculty') {
            state.activeView = 'attendance';
            state.filters.studentSearch = query;
          } else if (state.currentRole === 'Student') {
            state.activeView = 'dashboard';
            state.filters.studentSearch = query;
          } else {
            state.activeView = 'students';
            state.filters.studentSearch = query;
          }
          renderSidebar();
          renderView();
        }
      }
    });

    lucide.createIcons();
  }

  // =========================================================
  // 1. SUPER ADMIN DASHBOARD
  // =========================================================
  function renderSuperAdminDashboard(container) {
    const db = supabase.getDb();
    
    // Core Metrics
    const totalColleges = db.colleges.length;
    const totalStudents = db.students.length;
    const totalFaculty = db.faculty.length;
    const totalCameras = db.cameras.length;
    const totalAttendanceRecords = db.attendance.length;

    // Camera Health
    const onlineCameras = db.cameras.filter(c => c.status === 'Online').length;
    const cameraHealthPercent = totalCameras > 0 ? Math.round((onlineCameras / totalCameras) * 100) : 0;

    // Today's attendance statistics
    const todayStr = new Date().toISOString().split('T')[0];
    const todayAttendance = db.attendance.filter(a => a.date === todayStr);
    const todayPresent = todayAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const todayAbsent = todayAttendance.filter(a => a.status === 'Absent').length;
    
    // HTML Template
    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Super Admin Command Center</h1>
          <p>Global multi-tenant network status and system health</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-export-all-pdf"><i data-lucide="file-text"></i> System Audit PDF</button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Active Colleges</span>
            <div class="stat-icon"><i data-lucide="school"></i></div>
          </div>
          <div class="stat-value">${totalColleges}</div>
          <div class="stat-trend trend-up"><i data-lucide="trending-up"></i> +1 New Campus</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Enrolled Students</span>
            <div class="stat-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="stat-value">${totalStudents}</div>
          <div class="stat-trend trend-up"><i data-lucide="trending-up"></i> +12% YoY growth</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">AI Camera Nodes</span>
            <div class="stat-icon"><i data-lucide="video"></i></div>
          </div>
          <div class="stat-value">${onlineCameras}/${totalCameras}</div>
          <div class="stat-trend ${cameraHealthPercent > 80 ? 'trend-up' : 'trend-down'}">
            <i data-lucide="shield-check"></i> ${cameraHealthPercent}% Node Health
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Audited Logs</span>
            <div class="stat-icon"><i data-lucide="activity"></i></div>
          </div>
          <div class="stat-value">${totalAttendanceRecords}</div>
          <div class="stat-trend trend-up"><i data-lucide="clock"></i> Realtime Sync Active</div>
        </div>
      </div>

      <!-- Charts & Row -->
      <div class="dashboard-row">
        <!-- Attendance Analytics -->
        <div class="panel-card">
          <div class="panel-header">
            <h3 class="panel-title">System-wide Attendance Analytics (Last 7 Days)</h3>
            <span style="font-size:0.75rem; color: var(--gold-primary);">Weekly aggregation</span>
          </div>
          <div class="chart-container" id="super-admin-chart">
            <!-- Custom CSS bars rendered dynamically -->
          </div>
        </div>

        <!-- Camera Status Breakdown -->
        <div class="panel-card">
          <div class="panel-header">
            <h3 class="panel-title">Camera Cluster Health</h3>
          </div>
          <div class="ring-gauge-wrapper">
            <svg class="ring-gauge">
              <defs>
                <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#d4af37"/>
                  <stop offset="100%" stop-color="#aa771c"/>
                </linearGradient>
              </defs>
              <circle class="ring-circle-bg" cx="80" cy="80" r="70" />
              <circle class="ring-circle" cx="80" cy="80" r="70" id="camera-gauge-circle" />
            </svg>
            <div class="ring-gauge-value">
              <span id="camera-health-lbl">0%</span>
              <span class="ring-gauge-label">ONLINE</span>
            </div>
          </div>
          <div style="display:flex; justify-content:space-around; text-align:center; margin-top: 10px; font-size: 0.8rem;">
            <div>
              <p style="color:var(--status-online); font-weight:700;">${onlineCameras}</p>
              <p style="color:var(--text-secondary);">Active</p>
            </div>
            <div>
              <p style="color:var(--status-offline); font-weight:700;">${db.cameras.filter(c => c.status === 'Offline').length}</p>
              <p style="color:var(--text-secondary);">Offline</p>
            </div>
            <div>
              <p style="color:var(--status-connecting); font-weight:700;">${db.cameras.filter(c => c.status === 'Connecting').length}</p>
              <p style="color:var(--text-secondary);">Connecting</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent System Activity -->
      <div class="panel-card">
        <div class="panel-header">
          <h3 class="panel-title">System-wide Security Audit Trail</h3>
          <span style="font-size:0.75rem; color:var(--text-muted);">Real-time monitoring</span>
        </div>
        <div class="activity-list" id="super-audit-list">
          <!-- Populated dynamically -->
        </div>
      </div>
    `;

    // Render Weekly Analytics Chart
    renderWeeklyChart('super-admin-chart');

    // Trigger Ring Gauge Animation
    setTimeout(() => {
      const circle = document.getElementById('camera-gauge-circle');
      if (circle) {
        const radius = circle.r.baseVal.value;
        const circumference = 2 * Math.PI * radius;
        circle.style.strokeDasharray = circumference;
        const offset = circumference - (cameraHealthPercent / 100) * circumference;
        circle.style.strokeDashoffset = offset;
        document.getElementById('camera-health-lbl').textContent = `${cameraHealthPercent}%`;
      }
    }, 100);

    // Populate Audit Trail
    const auditList = document.getElementById('super-audit-list');
    const logs = db.audit_logs.slice(-5).reverse();
    if (logs.length === 0) {
      auditList.innerHTML = `<p class="activity-text" style="text-align:center; padding: 20px;">No recent security actions logged.</p>`;
    } else {
      logs.forEach(log => {
        const user = db.users.find(u => u.id === log.user_id);
        const dateFormatted = new Date(log.created_at).toLocaleString();
        
        let icon = 'shield-alert';
        let badgeClass = 'corrected';
        if (log.action.includes('CAMERA')) { icon = 'video'; badgeClass = 'camera'; }
        if (log.action.includes('STUDENT')) { icon = 'user-plus'; badgeClass = 'user'; }

        const div = document.createElement('div');
        div.className = 'activity-item';
        div.innerHTML = `
          <div class="activity-badge ${badgeClass}"><i data-lucide="${icon}"></i></div>
          <div class="activity-details">
            <p class="activity-text"><strong>${user ? user.full_name : 'System'}</strong> executed <strong>${log.action}</strong>: ${log.details} [IP: ${log.ip_address || 'Localhost'}]</p>
            <p class="activity-time">${dateFormatted}</p>
          </div>
        `;
        auditList.appendChild(div);
      });
    }

    // Attach Audit PDF print handler
    document.getElementById('btn-export-all-pdf').addEventListener('click', () => {
      window.print();
    });
  }

  // =========================================================
  // 2. COLLEGE ADMIN DASHBOARD
  // =========================================================
  function renderCollegeAdminDashboard(container) {
    const db = supabase.getDb();
    
    // College specific stats (assumed mapped to IUT c1)
    const collegeStudents = db.students.filter(s => s.department_id === 'd1' || s.department_id === 'd2').length;
    const collegeFaculty = db.faculty.filter(f => f.department_id === 'd1' || f.department_id === 'd2').length;
    const collegeDepts = db.departments.filter(d => d.college_id === 'c1').length;
    
    // Today's attendance
    const todayStr = new Date().toISOString().split('T')[0];
    const todayAttendance = db.attendance.filter(a => a.date === todayStr);
    const todayPresent = todayAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const todayTotal = todayAttendance.length;
    const attendancePct = todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 88; // Default seed metric

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>College Administration Hub</h1>
          <p>Metrics for Imperial University of Technology (IUT)</p>
        </div>
        <div style="display:flex; gap:12px;">
          <button class="btn-primary" id="btn-quick-admission"><i data-lucide="user-plus"></i> New Admission</button>
          <button class="btn-secondary" id="btn-quick-camera"><i data-lucide="plus-circle"></i> Add CCTV</button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Total Enrolments</span>
            <div class="stat-icon"><i data-lucide="graduation-cap"></i></div>
          </div>
          <div class="stat-value">${collegeStudents}</div>
          <div class="stat-trend trend-up"><i data-lucide="trending-up"></i> Live updates active</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Active Faculty</span>
            <div class="stat-icon"><i data-lucide="book-open"></i></div>
          </div>
          <div class="stat-value">${collegeFaculty}</div>
          <div class="stat-trend trend-up"><i data-lucide="award"></i> Across ${collegeDepts} Departments</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Daily Attendance Rate</span>
            <div class="stat-icon"><i data-lucide="check-circle-2"></i></div>
          </div>
          <div class="stat-value">${attendancePct}%</div>
          <div class="stat-trend trend-up"><i data-lucide="clock"></i> Today's active lectures</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Online CCTV Nodes</span>
            <div class="stat-icon"><i data-lucide="hard-drive"></i></div>
          </div>
          <div class="stat-value">${db.cameras.filter(c => c.status === 'Online').length} / ${db.cameras.length}</div>
          <div class="stat-trend trend-down"><i data-lucide="alert-circle"></i> 1 camera cluster offline</div>
        </div>
      </div>

      <!-- Main Dash Panel Row -->
      <div class="dashboard-row">
        <!-- Weekly Analytics Chart -->
        <div class="panel-card">
          <div class="panel-header">
            <h3 class="panel-title">AIT Campus Attendance Statistics</h3>
          </div>
          <div class="chart-container" id="college-admin-chart"></div>
        </div>

        <!-- Camera Status Breakdown -->
        <div class="panel-card">
          <div class="panel-header">
            <h3 class="panel-title">Today's Class Timetable</h3>
          </div>
          <div class="activity-list" id="college-timetable-list" style="max-height: 250px; overflow-y: auto;">
            <!-- Populated dynamically -->
          </div>
        </div>
      </div>
    `;

    renderWeeklyChart('college-admin-chart');

    // Populate Today's Schedules list
    const timetableList = document.getElementById('college-timetable-list');
    const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    
    // Seed timetable if empty
    let todayLectures = db.timetable.filter(t => t.day_of_week === dayName);
    // If weekend, just show Monday schedule as representation
    if (todayLectures.length === 0) {
      todayLectures = db.timetable.filter(t => t.day_of_week === 'Monday');
    }

    if (todayLectures.length === 0) {
      timetableList.innerHTML = `<p class="activity-text" style="text-align:center; padding: 20px;">No lecture timetables scheduled.</p>`;
    } else {
      todayLectures.forEach(l => {
        const subj = db.subjects.find(s => s.id === l.subject_id);
        const fac = db.faculty.find(f => f.id === l.faculty_id);
        const user = fac ? db.users.find(u => u.id === fac.user_id) : null;
        const room = db.classrooms.find(r => r.id === l.classroom_id);

        const div = document.createElement('div');
        div.className = 'activity-item';
        div.innerHTML = `
          <div class="activity-badge user"><i data-lucide="book-open"></i></div>
          <div class="activity-details">
            <p class="activity-text"><strong>${subj ? subj.name : 'Lecture'}</strong> (${l.start_time} - ${l.end_time})</p>
            <p class="activity-time">Instructor: ${user ? user.full_name : 'Faculty'} | Room: ${room ? room.name : 'Classroom'}</p>
          </div>
        `;
        timetableList.appendChild(div);
      });
    }

    // Modal quick triggers
    document.getElementById('btn-quick-admission').addEventListener('click', () => {
      openStudentFormModal();
    });
    document.getElementById('btn-quick-camera').addEventListener('click', () => {
      openCameraFormModal();
    });
  }

  // =========================================================
  // 3. FACULTY DASHBOARD
  // =========================================================
  function renderFacultyDashboard(container) {
    const db = supabase.getDb();
    
    // Find faculty profile
    const facultyProfile = db.faculty.find(f => f.user_id === state.currentUser.id);
    const facultyId = facultyProfile ? facultyProfile.id : 'f1';

    // Faculty lecture schedules
    const lectures = db.timetable.filter(t => t.faculty_id === facultyId);
    
    // Stats Calculations
    const totalClassesTaught = lectures.length;
    
    // Collect attendance records for classes taught by this faculty
    const lectureIds = lectures.map(l => l.id);
    const attendanceRecords = db.attendance.filter(a => lectureIds.includes(a.timetable_id));
    
    const totalPresents = attendanceRecords.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const avgAttendance = attendanceRecords.length > 0 ? Math.round((totalPresents / attendanceRecords.length) * 100) : 85;

    // Query Students under this faculty's subjects (CSE course students)
    const studentsCount = db.students.filter(s => s.course_id === 'co1').length;

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Faculty Dashboard</h1>
          <p>Welcome back, ${state.currentUser.full_name} | Department of Computer Science</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-faculty-mark-attendance"><i data-lucide="check-square"></i> Manual Entry</button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Lectures Assigned</span>
            <div class="stat-icon"><i data-lucide="book-open"></i></div>
          </div>
          <div class="stat-value">${totalClassesTaught}</div>
          <div class="stat-trend trend-up"><i data-lucide="smile"></i> Fully Scheduled</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Assigned Students</span>
            <div class="stat-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="stat-value">${studentsCount}</div>
          <div class="stat-trend trend-up"><i data-lucide="check"></i> Syncing with CCTV Node</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Avg. Class Attendance</span>
            <div class="stat-icon"><i data-lucide="bar-chart-2"></i></div>
          </div>
          <div class="stat-value">${avgAttendance}%</div>
          <div class="stat-trend ${avgAttendance >= 75 ? 'trend-up' : 'trend-down'}">
            <i data-lucide="percent"></i> Target min: 75%
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Open Corrections</span>
            <div class="stat-icon"><i data-lucide="help-circle"></i></div>
          </div>
          <div class="stat-value">0</div>
          <div class="stat-trend trend-up"><i data-lucide="shield-check"></i> Clean Log</div>
        </div>
      </div>

      <!-- Filters & Reports Area -->
      <div class="panel-card" style="margin-bottom: 30px;">
        <div class="panel-header">
          <h3 class="panel-title">Lecture Quick Logs</h3>
          <div style="display:flex; gap:10px;">
            <select class="filter-control" id="fac-select-subject">
              <option value="">All Assigned Subjects</option>
              ${db.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="custom-table" id="fac-quick-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Time Slot</th>
                <th>Subject Code</th>
                <th>Classroom</th>
                <th>Active CCTV</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <!-- Rendered Dynamically -->
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Populate Quick Table
    const tableBody = document.querySelector('#fac-quick-table tbody');
    if (lectures.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No assigned classes found in timetable database.</td></tr>`;
    } else {
      lectures.forEach(l => {
        const subj = db.subjects.find(s => s.id === l.subject_id);
        const room = db.classrooms.find(r => r.id === l.classroom_id);
        const cam = db.cameras.find(c => c.id === l.camera_id);

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${l.day_of_week}</strong></td>
          <td>${l.start_time} - ${l.end_time}</td>
          <td><span class="subject-card-code">${subj ? subj.code : 'N/A'}</span></td>
          <td>${room ? room.name : 'N/A'}</td>
          <td>
            <span class="camera-status-indicator">
              <span class="camera-status-dot ${cam && cam.status === 'Online' ? 'online' : 'offline'}"></span>
              ${cam ? cam.name : 'None'}
            </span>
          </td>
          <td>
            <button class="btn-primary btn-track-spec" data-timetable-id="${l.id}" style="padding: 6px 12px; font-size: 0.75rem;">
              <i data-lucide="eye" style="width:14px; height:14px;"></i> View Roll
            </button>
          </td>
        `;
        tableBody.appendChild(tr);
      });

      // Quick table click listener
      tableBody.querySelectorAll('.btn-track-spec').forEach(btn => {
        btn.addEventListener('click', () => {
          const timetableId = btn.getAttribute('data-timetable-id');
          state.activeView = 'attendance';
          state.filters.subject = ''; // Reset, let it filter by details inside attendance page
          renderSidebar();
          renderView();
        });
      });
    }

    document.getElementById('btn-faculty-mark-attendance').addEventListener('click', () => {
      state.activeView = 'attendance';
      renderSidebar();
      renderView();
    });
  }

  // =========================================================
  // 4. STUDENT DASHBOARD
  // =========================================================
  function renderStudentDashboard(container) {
    const db = supabase.getDb();
    
    // Find Student record
    const student = db.students.find(s => s.user_id === state.currentUser.id) || db.students[0];
    if (!student) {
      container.innerHTML = `<div class="empty-state"><i data-lucide="user-x"></i><h3>Student Profile Missing</h3></div>`;
      return;
    }

    // Get attendance for this student
    const studentAttendance = db.attendance.filter(a => a.student_id === student.id);
    const totalLectures = studentAttendance.length;
    const presentLectures = studentAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
    const overallPct = totalLectures > 0 ? Math.round((presentLectures / totalLectures) * 100) : 0;

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Student Academic Dashboard</h1>
          <p>Roll No: ${student.roll_number} | Department of Computer Science & Engineering</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-dl-report"><i data-lucide="download"></i> Download Term Report</button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card" style="grid-column: span 2; display: flex; flex-direction: row; align-items: center; justify-content: space-around;">
          <div class="ring-gauge-wrapper" style="height: 140px; width: 140px;">
            <svg class="ring-gauge" style="height: 120px; width: 120px;">
              <circle class="ring-circle-bg" cx="60" cy="60" r="50" style="stroke-width: 8;" />
              <circle class="ring-circle" cx="60" cy="60" r="50" id="student-gauge-circle" style="stroke-width: 8;" />
            </svg>
            <div class="ring-gauge-value" style="font-size: 1.5rem;">
              <span id="stud-health-lbl">0%</span>
            </div>
          </div>
          <div>
            <h3 style="font-family:var(--font-heading); font-size:1.2rem; color:var(--gold-primary);">Overall Attendance</h3>
            <p style="color:var(--text-secondary); margin-top:6px; font-size:0.9rem;">
              You have attended <strong>${presentLectures}</strong> out of <strong>${totalLectures}</strong> total lectures.
            </p>
            <p style="font-size: 0.8rem; color:${overallPct >= 75 ? 'var(--status-online)' : 'var(--status-offline)'}; margin-top:8px;">
              ${overallPct >= 75 ? '✔ Satisfies academic eligibility criteria.' : '⚠ Warning: Below minimum threshold of 75%.'}
            </p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Lectures Present</span>
            <div class="stat-icon"><i data-lucide="check-circle-2"></i></div>
          </div>
          <div class="stat-value">${presentLectures}</div>
          <div class="stat-trend trend-up">Marked via Camera AI</div>
        </div>

        <div class="stat-card">
          <div class="stat-header">
            <span class="stat-title">Total Absents</span>
            <div class="stat-icon"><i data-lucide="x-circle"></i></div>
          </div>
          <div class="stat-value" style="color: ${totalLectures - presentLectures > 5 ? 'var(--status-offline)' : 'var(--text-primary)'}">
            ${totalLectures - presentLectures}
          </div>
          <div class="stat-trend trend-down">Excused / Unexcused</div>
        </div>
      </div>

      <!-- Subject wise Breakdown -->
      <div class="panel-card" style="margin-bottom:30px;">
        <div class="panel-header">
          <h3 class="panel-title">Subject-wise Analytics</h3>
        </div>
        <div class="subject-grid" id="student-subject-grid">
          <!-- Populated dynamically -->
        </div>
      </div>

      <!-- Recent Class Entry logs -->
      <div class="panel-card">
        <div class="panel-header">
          <h3 class="panel-title">Recent Gate / Classroom Detections</h3>
        </div>
        <div class="table-wrapper">
          <table class="custom-table" id="student-history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Subject</th>
                <th>Classroom</th>
                <th>CCTV Camera</th>
                <th>Recognition Confidence</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <!-- Rendered dynamically -->
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Draw Student Circular Gauge
    setTimeout(() => {
      const circle = document.getElementById('student-gauge-circle');
      if (circle) {
        const radius = circle.r.baseVal.value;
        const circumference = 2 * Math.PI * radius;
        circle.style.strokeDasharray = circumference;
        const offset = circumference - (overallPct / 100) * circumference;
        circle.style.strokeDashoffset = offset;
        document.getElementById('stud-health-lbl').textContent = `${overallPct}%`;
      }
    }, 100);

    // Populate Subject Breakdowns
    const subjGrid = document.getElementById('student-subject-grid');
    const subjects = db.subjects;
    
    subjects.forEach(sub => {
      // Filter attendance records relating to this subject
      const ttIdsForSub = db.timetable.filter(t => t.subject_id === sub.id).map(t => t.id);
      const subAtt = studentAttendance.filter(a => ttIdsForSub.includes(a.timetable_id));
      
      const subTotal = subAtt.length;
      const subPresent = subAtt.filter(a => a.status === 'Present' || a.status === 'Late').length;
      const subPct = subTotal > 0 ? Math.round((subPresent / subTotal) * 100) : 85; // fallback

      const card = document.createElement('div');
      card.className = 'subject-card';
      card.innerHTML = `
        <div class="subject-card-header">
          <span class="subject-card-title">${sub.name}</span>
          <span class="subject-card-code">${sub.code}</span>
        </div>
        <div class="subject-card-bar-bg">
          <div class="subject-card-bar" style="width: ${subPct}%"></div>
        </div>
        <div class="subject-card-stats">
          <span>Lectures: ${subPresent}/${subTotal}</span>
          <span class="subject-card-pct ${subPct < 75 ? 'warning' : ''}">${subPct}%</span>
        </div>
      `;
      subjGrid.appendChild(card);
    });

    // Populate history table
    const tableBody = document.querySelector('#student-history-table tbody');
    const lastLogs = studentAttendance.slice(-5).reverse();

    if (lastLogs.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No recent attendance logs found.</td></tr>`;
    } else {
      lastLogs.forEach(log => {
        const t = db.timetable.find(time => time.id === log.timetable_id);
        const sub = t ? db.subjects.find(s => s.id === t.subject_id) : null;
        const room = t ? db.classrooms.find(r => r.id === t.classroom_id) : null;
        const cam = log.camera_id ? db.cameras.find(c => c.id === log.camera_id) : null;

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${log.date}</td>
          <td>${log.time}</td>
          <td>${sub ? sub.name : 'N/A'}</td>
          <td>${room ? room.name : 'N/A'}</td>
          <td>${cam ? cam.name : 'N/A'}</td>
          <td><strong style="color:var(--gold-primary)">${log.status === 'Absent' ? '0.0' : log.recognition_confidence}%</strong></td>
          <td><span class="status-pill ${log.status.toLowerCase()}">${log.status}</span></td>
        `;
        tableBody.appendChild(tr);
      });
    }

    // Attach Download report handler
    document.getElementById('btn-dl-report').addEventListener('click', () => {
      exportToCSV(studentAttendance, `Attendance_Report_${student.roll_number}.csv`);
    });
  }

  // =========================================================
  // 5. STUDENT ADMISSION MANAGEMENT
  // =========================================================
  function renderStudentsManagement(container) {
    const db = supabase.getDb();
    
    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Student Admission Database</h1>
          <p>Register new academic admissions and capture security biometric face images</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-add-student-modal"><i data-lucide="user-plus"></i> Admit Student</button>
        </div>
      </div>

      <!-- Filters Row -->
      <div class="filters-bar">
        <div class="search-input-wrapper">
          <i data-lucide="search"></i>
          <input type="text" class="filter-control" placeholder="Search roll, name, student ID..." id="stud-search-filter">
        </div>
        <div class="filter-group">
          <select class="filter-control" id="stud-dept-filter">
            <option value="">All Departments</option>
            ${db.departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <select class="filter-control" id="stud-sec-filter">
            <option value="">All Sections</option>
            ${db.sections.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
        </div>
        <button class="btn-secondary" id="btn-clear-stud-filters">Clear</button>
      </div>

      <!-- Students Table Panel -->
      <div class="panel-card">
        <div class="table-wrapper">
          <table class="custom-table" id="students-table">
            <thead>
              <tr>
                <th>Avatar</th>
                <th>Student ID</th>
                <th>Roll Number</th>
                <th>Full Name</th>
                <th>Department</th>
                <th>Sem/Section</th>
                <th>Biometrics</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <!-- Populate dynamically -->
            </tbody>
          </table>
        </div>

        <div class="pagination-container">
          <span class="pagination-info" id="stud-pagination-info">Showing 1 to 5 of 10 students</span>
          <div class="pagination-actions">
            <button class="btn-secondary" id="btn-stud-prev" style="padding: 6px 12px;"><i data-lucide="chevron-left"></i></button>
            <button class="btn-secondary" id="btn-stud-next" style="padding: 6px 12px;"><i data-lucide="chevron-right"></i></button>
          </div>
        </div>
      </div>
    `;

    // Filter elements triggers
    const searchFilter = document.getElementById('stud-search-filter');
    const deptFilter = document.getElementById('stud-dept-filter');
    const secFilter = document.getElementById('stud-sec-filter');

    // Restore search input from state if set
    if (state.filters.studentSearch) {
      searchFilter.value = state.filters.studentSearch;
    }

    const triggerFilterUpdate = () => {
      state.filters.studentSearch = searchFilter.value.trim().toLowerCase();
      state.filters.department = deptFilter.value;
      state.filters.section = secFilter.value;
      state.studentsPagination.currentPage = 1; // reset page
      populateStudentsTable();
    };

    searchFilter.addEventListener('input', triggerFilterUpdate);
    deptFilter.addEventListener('change', triggerFilterUpdate);
    secFilter.addEventListener('change', triggerFilterUpdate);

    document.getElementById('btn-clear-stud-filters').addEventListener('click', () => {
      searchFilter.value = '';
      deptFilter.value = '';
      secFilter.value = '';
      state.filters.studentSearch = '';
      state.filters.department = '';
      state.filters.section = '';
      populateStudentsTable();
    });

    // Pagination Click triggers
    document.getElementById('btn-stud-prev').addEventListener('click', () => {
      if (state.studentsPagination.currentPage > 1) {
        state.studentsPagination.currentPage--;
        populateStudentsTable();
      }
    });

    document.getElementById('btn-stud-next').addEventListener('click', () => {
      state.studentsPagination.currentPage++;
      populateStudentsTable();
    });

    // Open Admission modal
    document.getElementById('btn-add-student-modal').addEventListener('click', () => {
      openStudentFormModal();
    });

    // Run first pagination check
    populateStudentsTable();
  }

  function populateStudentsTable() {
    const db = supabase.getDb();
    let data = [...db.students];

    // Filter logic
    if (state.filters.studentSearch) {
      const q = state.filters.studentSearch;
      data = data.filter(s => {
        const u = db.users.find(usr => usr.id === s.user_id);
        return s.roll_number.toLowerCase().includes(q) || 
               s.student_id.toLowerCase().includes(q) || 
               (u && u.full_name.toLowerCase().includes(q));
      });
    }

    if (state.filters.department) {
      data = data.filter(s => s.department_id === state.filters.department);
    }

    if (state.filters.section) {
      data = data.filter(s => s.section_id === state.filters.section);
    }

    // Pagination calculations
    const totalItems = data.length;
    const page = state.studentsPagination.currentPage;
    const limit = state.studentsPagination.itemsPerPage;
    const totalPages = Math.ceil(totalItems / limit) || 1;

    // Boundary check
    if (page > totalPages) {
      state.studentsPagination.currentPage = totalPages;
    }

    const startIdx = (state.studentsPagination.currentPage - 1) * limit;
    const endIdx = Math.min(startIdx + limit, totalItems);
    
    // Slice page
    const pageData = data.slice(startIdx, endIdx);

    const tableBody = document.querySelector('#students-table tbody');
    tableBody.innerHTML = '';

    if (pageData.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:30px;">No student records match active filters.</td></tr>`;
      document.getElementById('stud-pagination-info').textContent = 'Showing 0 of 0';
      return;
    }

    pageData.forEach(s => {
      const user = db.users.find(u => u.id === s.user_id);
      const dept = db.departments.find(d => d.id === s.department_id);
      const sem = db.semesters.find(sm => sm.id === s.semester_id);
      const sec = db.sections.find(sc => sc.id === s.section_id);

      // Count biometric images
      const imagesCount = db.face_images.filter(img => img.student_id === s.id).length;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><img src="${user ? user.profile_image_url : ''}" class="user-avatar" style="width:34px; height:34px;" alt="Avatar"></td>
        <td><strong>${s.student_id}</strong></td>
        <td>${s.roll_number}</td>
        <td>${user ? user.full_name : 'Unknown'}</td>
        <td>${dept ? dept.code : 'N/A'}</td>
        <td>${sem ? sem.name : ''} / ${sec ? sec.name : ''}</td>
        <td>
          <span class="status-pill ${imagesCount >= 5 ? 'present' : 'late'}" style="font-size:0.7rem;">
            <i data-lucide="check-circle" style="width:12px; height:12px;"></i> ${imagesCount} Images
          </span>
        </td>
        <td>
          <div style="display:flex; gap:8px;">
            <button class="btn-secondary btn-view-profile" data-student-id="${s.id}" style="padding: 4px 8px; font-size: 0.75rem;">Profile</button>
            <button class="btn-outline btn-edit-student" data-student-id="${s.id}" style="padding: 4px 8px; font-size: 0.75rem;"><i data-lucide="edit-3" style="width:12px; height:12px;"></i></button>
            <button class="btn-danger btn-delete-student" data-student-id="${s.id}" style="padding: 4px 8px; font-size: 0.75rem;"><i data-lucide="trash-2" style="width:12px; height:12px;"></i></button>
          </div>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    // Update Pagination labels
    document.getElementById('stud-pagination-info').textContent = `Showing ${totalItems === 0 ? 0 : startIdx + 1} to ${endIdx} of ${totalItems} admissions`;
    
    // Wire up buttons click events
    tableBody.querySelectorAll('.btn-view-profile').forEach(btn => {
      btn.addEventListener('click', () => {
        openStudentProfileModal(btn.getAttribute('data-student-id'));
      });
    });

    tableBody.querySelectorAll('.btn-edit-student').forEach(btn => {
      btn.addEventListener('click', () => {
        openStudentFormModal(btn.getAttribute('data-student-id'));
      });
    });

    tableBody.querySelectorAll('.btn-delete-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const studentId = btn.getAttribute('data-student-id');
        if (confirm('Are you sure you want to permanently delete this student admission record? This action deletes all logs and biometrics.')) {
          deleteStudentAdmission(studentId);
        }
      });
    });

    lucide.createIcons();
  }

  // Action methods
  function deleteStudentAdmission(studentId) {
    const db = supabase.getDb();
    const student = db.students.find(s => s.id === studentId);
    if (!student) return;

    // Delete user profile mapping
    db.users = db.users.filter(u => u.id !== student.user_id);
    db.user_roles = db.user_roles.filter(ur => ur.user_id !== student.user_id);
    db.students = db.students.filter(s => s.id !== studentId);
    db.face_images = db.face_images.filter(img => img.student_id !== studentId);
    db.attendance = db.attendance.filter(a => a.student_id !== studentId);

    // Save
    supabase.saveDb(db);
    showToast('Student record deleted successfully', 'success');
    populateStudentsTable();
  }

  // =========================================================
  // 6. CCTV CAMERA MANAGEMENT
  // =========================================================
  function renderCamerasManagement(container) {
    const db = supabase.getDb();

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>CCTV Cameras Directory</h1>
          <p>Register RTSP endpoints, classrooms, and check connectivity status</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-add-camera-modal"><i data-lucide="plus-circle"></i> Register Camera</button>
        </div>
      </div>

      <!-- Cameras Grid List -->
      <div class="panel-card">
        <div class="table-wrapper">
          <table class="custom-table" id="cameras-table">
            <thead>
              <tr>
                <th>Camera Name</th>
                <th>Location Building</th>
                <th>Floor/Classroom</th>
                <th>RTSP Endpoint</th>
                <th>Connection Status</th>
                <th>Last Ping</th>
                <th>Node Power</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <!-- Rendered dynamically -->
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Populate cameras
    populateCamerasTable();

    document.getElementById('btn-add-camera-modal').addEventListener('click', () => {
      openCameraFormModal();
    });
  }

  function populateCamerasTable() {
    const db = supabase.getDb();
    const tableBody = document.querySelector('#cameras-table tbody');
    tableBody.innerHTML = '';

    if (db.cameras.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center;">No CCTV IP cameras configured in cluster.</td></tr>`;
      return;
    }

    db.cameras.forEach(cam => {
      const room = db.classrooms.find(r => r.id === cam.classroom_id);
      const pingFormatted = cam.last_connected_time ? new Date(cam.last_connected_time).toLocaleTimeString() : 'Never';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${cam.name}</strong></td>
        <td>${cam.building}</td>
        <td>${cam.floor} | ${room ? room.name : 'Unassigned'}</td>
        <td><code style="color:var(--gold-primary); font-size:0.8rem;">${cam.rtsp_url}</code></td>
        <td>
          <span class="camera-status-indicator">
            <span class="camera-status-dot ${cam.status.toLowerCase()}"></span>
            ${cam.status}
          </span>
        </td>
        <td>${pingFormatted}</td>
        <td>
          <span class="status-pill ${cam.is_enabled ? 'present' : 'excused'}" style="font-size:0.7rem;">
            ${cam.is_enabled ? 'Active' : 'Disabled'}
          </span>
        </td>
        <td>
          <div style="display:flex; gap:8px;">
            <button class="btn-secondary btn-test-ping" data-camera-id="${cam.id}" style="padding: 4px 8px; font-size: 0.75rem;">Ping</button>
            <button class="btn-outline btn-edit-camera" data-camera-id="${cam.id}" style="padding: 4px 8px; font-size: 0.75rem;"><i data-lucide="edit-3" style="width:12px; height:12px;"></i></button>
            <button class="btn-danger btn-delete-camera" data-camera-id="${cam.id}" style="padding: 4px 8px; font-size: 0.75rem;"><i data-lucide="trash-2" style="width:12px; height:12px;"></i></button>
          </div>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    // Wire up events
    tableBody.querySelectorAll('.btn-test-ping').forEach(btn => {
      btn.addEventListener('click', () => {
        const camId = btn.getAttribute('data-camera-id');
        testCameraConnectivity(camId);
      });
    });

    tableBody.querySelectorAll('.btn-edit-camera').forEach(btn => {
      btn.addEventListener('click', () => {
        openCameraFormModal(btn.getAttribute('data-camera-id'));
      });
    });

    tableBody.querySelectorAll('.btn-delete-camera').forEach(btn => {
      btn.addEventListener('click', () => {
        const camId = btn.getAttribute('data-camera-id');
        if (confirm('Remove this camera node from local clusters?')) {
          const updatedDb = supabase.getDb();
          updatedDb.cameras = updatedDb.cameras.filter(c => c.id !== camId);
          supabase.saveDb(updatedDb);
          showToast('Camera configuration deleted', 'success');
          populateCamerasTable();
        }
      });
    });

    lucide.createIcons();
  }

  function testCameraConnectivity(camId) {
    showToast('Pinging RTSP port endpoints...', 'info');
    
    const dbState = supabase.getDb();
    const camera = dbState.cameras.find(c => c.id === camId);
    if (!camera) return;

    // Simulate response delay
    setTimeout(() => {
      // 90% chance to go online
      const success = Math.random() > 0.15;
      camera.status = success ? 'Online' : 'Offline';
      camera.last_connected_time = new Date().toISOString();
      
      supabase.saveDb(dbState);
      
      if (success) {
        showToast(`Camera node "${camera.name}" connection verified!`, 'success');
      } else {
        showToast(`Connection timeout on camera "${camera.name}"`, 'danger');
        
        // Log alert in notification bucket
        const alertMsg = `IP CCTV node "${camera.name}" in building "${camera.building}" failed ping tests. Check physical switches.`;
        supabase.from('notifications').insert({
          user_id: 'u_admin', // Send to admin
          title: 'CCTV Camera Offline Alert',
          message: alertMsg,
          type: 'Camera Offline Alert',
          is_read: false
        });
      }
      populateCamerasTable();
    }, 1500);
  }

  // =========================================================
  // 7. TIMETABLE SCHEDULES MANAGEMENT
  // =========================================================
  function renderTimetableManagement(container) {
    const db = supabase.getDb();

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Timetable Schedules Planner</h1>
          <p>Map classrooms, faculty assignations, subjects, and camera nodes together</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-add-schedule-modal"><i data-lucide="plus-circle"></i> Add Lecture Slot</button>
        </div>
      </div>

      <!-- Weekly Schedule layout view -->
      <div class="panel-card">
        <div class="panel-header">
          <h3 class="panel-title">Active Timetable Roll</h3>
        </div>
        
        <div class="timetable-grid" id="timetable-slots-view">
          <!-- Calendar columns populated dynamically -->
        </div>
      </div>
    `;

    populateTimetableGrid();

    document.getElementById('btn-add-schedule-modal').addEventListener('click', () => {
      openTimetableFormModal();
    });
  }

  function populateTimetableGrid() {
    const db = supabase.getDb();
    const container = document.getElementById('timetable-slots-view');
    container.innerHTML = '';

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    days.forEach(day => {
      const col = document.createElement('div');
      col.className = 'timetable-day-column';
      col.innerHTML = `<div class="timetable-day-header">${day}</div>`;

      const schedules = db.timetable.filter(t => t.day_of_week === day);

      if (schedules.length === 0) {
        col.innerHTML += `<p style="font-size:0.75rem; text-align:center; color:var(--text-muted); padding:20px; border:1px dashed var(--border-color); border-radius:var(--radius-md);">No lectures</p>`;
      } else {
        // Sort by start time
        schedules.sort((a,b) => a.start_time.localeCompare(b.start_time));
        
        schedules.forEach(s => {
          const subj = db.subjects.find(sub => sub.id === s.subject_id);
          const fac = db.faculty.find(f => f.id === s.faculty_id);
          const facUser = fac ? db.users.find(u => u.id === fac.user_id) : null;
          const room = db.classrooms.find(r => r.id === s.classroom_id);

          const card = document.createElement('div');
          card.className = 'timetable-card';
          card.innerHTML = `
            <div class="timetable-subject">${subj ? subj.name : 'Unknown'}</div>
            <div class="timetable-time"><i data-lucide="clock" style="width:10px; height:10px; display:inline; margin-right:4px;"></i>${s.start_time} - ${s.end_time}</div>
            <div class="timetable-room">Room: ${room ? room.name : 'N/A'}</div>
            <div class="timetable-faculty">Prof: ${facUser ? facUser.full_name : 'N/A'}</div>
            <button class="btn-danger btn-delete-sched" data-sched-id="${s.id}" style="padding: 2px 4px; font-size: 0.65rem; margin-top:8px; align-self: flex-end;">Delete</button>
          `;
          col.appendChild(card);
        });
      }

      container.appendChild(col);
    });

    // Delete schedule handler
    container.querySelectorAll('.btn-delete-sched').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-sched-id');
        if (confirm('Delete this scheduled lecture slot?')) {
          const stateDb = supabase.getDb();
          stateDb.timetable = stateDb.timetable.filter(t => t.id !== id);
          supabase.saveDb(stateDb);
          showToast('Timetable slot deleted successfully', 'success');
          populateTimetableGrid();
        }
      });
    });

    lucide.createIcons();
  }

  // =========================================================
  // 8. DAILY ATTENDANCE & FACULTY MANUAL EDIT VIEW
  // =========================================================
  function renderAttendanceList(container) {
    const db = supabase.getDb();

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Track Attendance Records</h1>
          <p>Manual updates, audit checks, and CCTV override logs</p>
        </div>
        <div>
          <button class="btn-primary" id="btn-export-att"><i data-lucide="download"></i> Export CSV</button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-bar">
        <div class="search-input-wrapper">
          <i data-lucide="search"></i>
          <input type="text" class="filter-control" placeholder="Search student name/roll..." id="att-search-filter">
        </div>
        <div class="filter-group">
          <select class="filter-control" id="att-subj-filter">
            <option value="">All Subjects</option>
            ${db.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
          </select>
        </div>
        <div class="filter-group">
          <select class="filter-control" id="att-status-filter">
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Late">Late</option>
            <option value="Absent">Absent</option>
            <option value="Excused">Excused</option>
          </select>
        </div>
        <button class="btn-secondary" id="btn-clear-att-filters">Clear</button>
      </div>

      <!-- Attendance Table -->
      <div class="panel-card">
        <div class="table-wrapper">
          <table class="custom-table" id="attendance-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll Number</th>
                <th>Subject</th>
                <th>Classroom</th>
                <th>Date & Time</th>
                <th>AI Confidence</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <!-- Render dynamically -->
            </tbody>
          </table>
        </div>
        
        <div class="pagination-container">
          <span class="pagination-info" id="att-pagination-info">Showing 1 to 10 of 100 entries</span>
          <div class="pagination-actions">
            <button class="btn-secondary" id="btn-att-prev" style="padding: 6px 12px;"><i data-lucide="chevron-left"></i></button>
            <button class="btn-secondary" id="btn-att-next" style="padding: 6px 12px;"><i data-lucide="chevron-right"></i></button>
          </div>
        </div>
      </div>
    `;

    const searchInput = document.getElementById('att-search-filter');
    const subjFilter = document.getElementById('att-subj-filter');
    const statusFilter = document.getElementById('att-status-filter');

    // Populate search input from state if set
    if (state.filters.studentSearch) {
      searchInput.value = state.filters.studentSearch;
    }

    const triggerFilterUpdate = () => {
      state.filters.studentSearch = searchInput.value.trim().toLowerCase();
      state.filters.subject = subjFilter.value;
      state.filters.status = statusFilter.value;
      state.attendancePagination.currentPage = 1;
      populateAttendanceTable();
    };

    searchInput.addEventListener('input', triggerFilterUpdate);
    subjFilter.addEventListener('change', triggerFilterUpdate);
    statusFilter.addEventListener('change', triggerFilterUpdate);

    document.getElementById('btn-clear-att-filters').addEventListener('click', () => {
      searchInput.value = '';
      subjFilter.value = '';
      statusFilter.value = '';
      state.filters.studentSearch = '';
      state.filters.subject = '';
      state.filters.status = '';
      populateAttendanceTable();
    });

    document.getElementById('btn-att-prev').addEventListener('click', () => {
      if (state.attendancePagination.currentPage > 1) {
        state.attendancePagination.currentPage--;
        populateAttendanceTable();
      }
    });

    document.getElementById('btn-att-next').addEventListener('click', () => {
      state.attendancePagination.currentPage++;
      populateAttendanceTable();
    });

    document.getElementById('btn-export-att').addEventListener('click', () => {
      exportAttendanceCSV();
    });

    populateAttendanceTable();
  }

  function populateAttendanceTable() {
    const db = supabase.getDb();
    let data = [...db.attendance];

    // Filters application
    if (state.filters.studentSearch) {
      const q = state.filters.studentSearch;
      data = data.filter(a => {
        const s = db.students.find(stud => stud.id === a.student_id);
        const u = s ? db.users.find(usr => usr.id === s.user_id) : null;
        return s?.roll_number.toLowerCase().includes(q) || (u && u.full_name.toLowerCase().includes(q));
      });
    }

    if (state.filters.subject) {
      const timetableIds = db.timetable.filter(t => t.subject_id === state.filters.subject).map(t => t.id);
      data = data.filter(a => timetableIds.includes(a.timetable_id));
    }

    if (state.filters.status) {
      data = data.filter(a => a.status === state.filters.status);
    }

    // Sort by date/time descending (most recent first)
    data.sort((a, b) => {
      const d1 = new Date(`${a.date}T${a.time}`);
      const d2 = new Date(`${b.date}T${b.time}`);
      return d2 - d1;
    });

    // Pagination calculations
    const totalItems = data.length;
    const page = state.attendancePagination.currentPage;
    const limit = state.attendancePagination.itemsPerPage;
    const totalPages = Math.ceil(totalItems / limit) || 1;

    if (page > totalPages) {
      state.attendancePagination.currentPage = totalPages;
    }

    const startIdx = (state.attendancePagination.currentPage - 1) * limit;
    const endIdx = Math.min(startIdx + limit, totalItems);
    
    const pageData = data.slice(startIdx, endIdx);

    const tableBody = document.querySelector('#attendance-table tbody');
    tableBody.innerHTML = '';

    if (pageData.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:30px;">No attendance logs found.</td></tr>`;
      document.getElementById('att-pagination-info').textContent = 'Showing 0 of 0';
      return;
    }

    pageData.forEach(a => {
      const s = db.students.find(stud => stud.id === a.student_id);
      const u = s ? db.users.find(usr => usr.id === s.user_id) : null;
      const t = db.timetable.find(time => time.id === a.timetable_id);
      const subj = t ? db.subjects.find(sub => sub.id === t.subject_id) : null;
      const room = t ? db.classrooms.find(r => r.id === t.classroom_id) : null;

      const confColor = a.status === 'Absent' ? 'var(--text-muted)' : (a.recognition_confidence >= 85 ? 'var(--status-online)' : 'var(--status-warning)');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${u ? u.full_name : 'Unknown'}</strong></td>
        <td>${s ? s.roll_number : 'N/A'}</td>
        <td>${subj ? subj.name : 'N/A'}</td>
        <td>${room ? room.name : 'N/A'}</td>
        <td>${a.date} <span style="color:var(--text-secondary); font-size:0.8rem; font-family:monospace; margin-left:4px;">${a.time}</span></td>
        <td><strong style="color:${confColor}">${a.status === 'Absent' ? '0.00' : a.recognition_confidence}%</strong></td>
        <td><span class="status-pill ${a.status.toLowerCase()}">${a.status}</span></td>
        <td>
          <button class="btn-outline btn-correct-attendance" data-att-id="${a.id}" style="padding: 4px 8px; font-size: 0.75rem;">Correct</button>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    document.getElementById('att-pagination-info').textContent = `Showing ${totalItems === 0 ? 0 : startIdx + 1} to ${endIdx} of ${totalItems} attendance records`;

    // Hook edit buttons
    tableBody.querySelectorAll('.btn-correct-attendance').forEach(btn => {
      btn.addEventListener('click', () => {
        openAttendanceCorrectionModal(btn.getAttribute('data-att-id'));
      });
    });

    lucide.createIcons();
  }

  function openAttendanceCorrectionModal(attId) {
    const db = supabase.getDb();
    const att = db.attendance.find(a => a.id === attId);
    if (!att) return;

    const s = db.students.find(stud => stud.id === att.student_id);
    const u = s ? db.users.find(usr => usr.id === s.user_id) : null;
    const t = db.timetable.find(time => time.id === att.timetable_id);
    const subj = t ? db.subjects.find(sub => sub.id === t.subject_id) : null;

    const modal = document.getElementById('modal-overlay');
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Correct Attendance Status</h2>
          <button class="modal-close" id="btn-close-modal"><i data-lucide="x"></i></button>
        </div>
        <form id="frm-correct-attendance">
          <div class="modal-body">
            <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:15px;">
              Overriding student log for <strong>${u ? u.full_name : ''}</strong> in class <strong>${subj ? subj.name : ''}</strong> on <strong>${att.date}</strong>.
            </p>
            
            <div class="form-group" style="margin-bottom:15px;">
              <label>Attendance Status</label>
              <select class="filter-control" name="status" style="width:100%;">
                <option value="Present" ${att.status === 'Present' ? 'selected' : ''}>Present</option>
                <option value="Late" ${att.status === 'Late' ? 'selected' : ''}>Late</option>
                <option value="Absent" ${att.status === 'Absent' ? 'selected' : ''}>Absent</option>
                <option value="Excused" ${att.status === 'Excused' ? 'selected' : ''}>Excused</option>
              </select>
            </div>
            
            <div class="form-group">
              <label>Reason for Manual Adjustment</label>
              <textarea name="reason" placeholder="e.g., student had medical slip, camera mismatch override..." rows="3" required style="width:100%; resize:none;"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" id="btn-cancel-modal">Cancel</button>
            <button type="submit" class="btn-primary">Apply Override</button>
          </div>
        </form>
      </div>
    `;

    modal.classList.add('active');
    lucide.createIcons();

    // Bindings
    const closeModal = () => modal.classList.remove('active');
    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);

    document.getElementById('frm-correct-attendance').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const newStatus = fd.get('status');
      const reason = fd.get('reason');

      const oldStatus = att.status;

      // Update record in database
      const dbState = supabase.getDb();
      const dbAtt = dbState.attendance.find(a => a.id === attId);
      dbAtt.status = newStatus;
      if (newStatus !== 'Absent' && dbAtt.recognition_confidence === 0) {
        dbAtt.recognition_confidence = 100.00; // Manual correction confidence
      }

      // Add to attendance_logs (audit log)
      dbState.attendance_logs.push({
        id: 'alog_' + Math.random().toString(36).substring(2, 11),
        attendance_id: attId,
        updated_by_user_id: state.currentUser.id,
        previous_status: oldStatus,
        new_status: newStatus,
        reason: reason,
        created_at: new Date().toISOString()
      });

      // Add System general audit log
      dbState.audit_logs.push({
        id: 'aud_' + Math.random().toString(36).substring(2, 11),
        user_id: state.currentUser.id,
        action: 'ATTENDANCE_CORRECTED',
        details: `Corrected status of ${u?.full_name} for ${subj?.name} from ${oldStatus} to ${newStatus}. Reason: ${reason}`,
        ip_address: '192.168.1.88',
        created_at: new Date().toISOString()
      });

      // Insert notification for the student
      if (s) {
        dbState.notifications.push({
          id: 'n_' + Math.random().toString(36).substring(2, 11),
          user_id: s.user_id,
          title: 'Attendance Corrected',
          message: `Your attendance record for "${subj?.name}" on ${att.date} was manually adjusted to "${newStatus}" by ${state.currentUser.full_name}.`,
          type: 'Attendance Corrected',
          is_read: false,
          created_at: new Date().toISOString()
        });
      }

      supabase.saveDb(dbState);
      showToast('Attendance record corrected and audited', 'success');
      closeModal();
      populateAttendanceTable();
    });
  }

  function exportAttendanceCSV() {
    const db = supabase.getDb();
    
    // Header Row
    let csvContent = "Student Name,Roll Number,Subject,Classroom,Date,Time,AI Confidence,Status\n";

    db.attendance.forEach(a => {
      const s = db.students.find(stud => stud.id === a.student_id);
      const u = s ? db.users.find(usr => usr.id === s.user_id) : null;
      const t = db.timetable.find(time => time.id === a.timetable_id);
      const subj = t ? db.subjects.find(sub => sub.id === t.subject_id) : null;
      const room = t ? db.classrooms.find(r => r.id === t.classroom_id) : null;

      const name = u ? u.full_name.replace(/,/g, '') : 'Unknown';
      const roll = s ? s.roll_number : 'N/A';
      const sub = subj ? subj.name.replace(/,/g, '') : 'N/A';
      const rm = room ? room.name : 'N/A';
      
      csvContent += `${name},${roll},${sub},${rm},${a.date},${a.time},${a.status === 'Absent' ? '0.0' : a.recognition_confidence}%,${a.status}\n`;
    });

    exportToCSV(csvContent, "FaceAttend_Attendance_Export.csv");
  }

  // =========================================================
  // 9. REPORTS VIEW WITH FILTER ACTIONS
  // =========================================================
  function renderReportsView(container) {
    const db = supabase.getDb();

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>Analytics Reports Engine</h1>
          <p>Generate academic summaries, filter records, and export to CSV/Excel spreadsheets</p>
        </div>
      </div>

      <!-- Filters Card Panel -->
      <div class="panel-card" style="margin-bottom: 24px;">
        <div class="panel-header">
          <h3 class="panel-title">Build Custom Filter Report</h3>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>Select Department</label>
            <select class="filter-control" id="rep-dept">
              <option value="">All Departments</option>
              ${db.departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Select Semester</label>
            <select class="filter-control" id="rep-sem">
              <option value="">All Semesters</option>
              ${db.semesters.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Select Subject</label>
            <select class="filter-control" id="rep-subj">
              <option value="">All Subjects</option>
              ${db.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Academic Date</label>
            <input type="date" class="filter-control" id="rep-date">
          </div>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:12px; border-top:1px solid var(--border-color); padding-top:20px;">
          <button class="btn-secondary" id="btn-clear-rep">Reset</button>
          <button class="btn-primary" id="btn-generate-rep">Generate Report</button>
        </div>
      </div>

      <!-- Query Results Panel -->
      <div class="panel-card" id="rep-results-card" style="display:none;">
        <div class="panel-header">
          <h3 class="panel-title">Report Data Summary</h3>
          <div style="display:flex; gap:10px;">
            <button class="btn-outline" id="btn-export-csv" style="padding:6px 12px; font-size:0.75rem;"><i data-lucide="file"></i> Export CSV</button>
            <button class="btn-outline" id="btn-export-excel" style="padding:6px 12px; font-size:0.75rem;"><i data-lucide="file-spreadsheet"></i> Excel format</button>
            <button class="btn-secondary" id="btn-print-rep" style="padding:6px 12px; font-size:0.75rem;"><i data-lucide="printer"></i> Print PDF</button>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="custom-table" id="rep-results-table">
            <thead>
              <!-- Dynamic -->
            </thead>
            <tbody>
              <!-- Dynamic -->
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Events
    const generateBtn = document.getElementById('btn-generate-rep');
    const resultsCard = document.getElementById('rep-results-card');

    generateBtn.addEventListener('click', () => {
      generateReportData();
    });

    document.getElementById('btn-clear-rep').addEventListener('click', () => {
      document.getElementById('rep-dept').value = '';
      document.getElementById('rep-sem').value = '';
      document.getElementById('rep-subj').value = '';
      document.getElementById('rep-date').value = '';
      resultsCard.style.display = 'none';
    });
  }

  function generateReportData() {
    const db = supabase.getDb();
    const deptVal = document.getElementById('rep-dept').value;
    const semVal = document.getElementById('rep-sem').value;
    const subjVal = document.getElementById('rep-subj').value;
    const dateVal = document.getElementById('rep-date').value;

    let data = [...db.attendance];

    // Filter logic
    if (deptVal) {
      const studentIdsInDept = db.students.filter(s => s.department_id === deptVal).map(s => s.id);
      data = data.filter(a => studentIdsInDept.includes(a.student_id));
    }

    if (semVal) {
      const studentIdsInSem = db.students.filter(s => s.semester_id === semVal).map(s => s.id);
      data = data.filter(a => studentIdsInSem.includes(a.student_id));
    }

    if (subjVal) {
      const ttIds = db.timetable.filter(t => t.subject_id === subjVal).map(t => t.id);
      data = data.filter(a => ttIds.includes(a.timetable_id));
    }

    if (dateVal) {
      data = data.filter(a => a.date === dateVal);
    }

    // Build Table Content
    const tableHeader = document.querySelector('#rep-results-table thead');
    const tableBody = document.querySelector('#rep-results-table tbody');

    tableHeader.innerHTML = `
      <tr>
        <th>Student Name</th>
        <th>Roll Number</th>
        <th>Department</th>
        <th>Subject</th>
        <th>Date & Time</th>
        <th>Confidence</th>
        <th>Status</th>
      </tr>
    `;

    tableBody.innerHTML = '';

    if (data.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px;">No attendance logs found matching filters. Try adjusting query values.</td></tr>`;
    } else {
      data.forEach(a => {
        const s = db.students.find(stud => stud.id === a.student_id);
        const u = s ? db.users.find(usr => usr.id === s.user_id) : null;
        const d = s ? db.departments.find(dept => dept.id === s.department_id) : null;
        const t = db.timetable.find(time => time.id === a.timetable_id);
        const sub = t ? db.subjects.find(subj => subj.id === t.subject_id) : null;

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${u ? u.full_name : 'Unknown'}</strong></td>
          <td>${s ? s.roll_number : 'N/A'}</td>
          <td>${d ? d.code : 'N/A'}</td>
          <td>${sub ? sub.name : 'N/A'}</td>
          <td>${a.date} <span style="color:var(--text-muted); font-size:0.75rem;">${a.time}</span></td>
          <td>${a.status === 'Absent' ? '0.00' : a.recognition_confidence}%</td>
          <td><span class="status-pill ${a.status.toLowerCase()}">${a.status}</span></td>
        `;
        tableBody.appendChild(tr);
      });
    }

    // Show panel card
    const resultsCard = document.getElementById('rep-results-card');
    resultsCard.style.display = 'block';

    // Hook downloads
    document.getElementById('btn-export-csv').onclick = () => {
      triggerDownloadCSV(data);
    };
    document.getElementById('btn-export-excel').onclick = () => {
      triggerDownloadCSV(data); // CSV handles excel loading naturally
    };
    document.getElementById('btn-print-rep').onclick = () => {
      window.print();
    };

    lucide.createIcons();
    showToast(`Compiled report with ${data.length} records`, 'success');
  }

  function triggerDownloadCSV(records) {
    const db = supabase.getDb();
    let csv = "Student Name,Roll Number,Department,Subject,Date,Time,Confidence,Status\n";

    records.forEach(a => {
      const s = db.students.find(stud => stud.id === a.student_id);
      const u = s ? db.users.find(usr => usr.id === s.user_id) : null;
      const d = s ? db.departments.find(dept => dept.id === s.department_id) : null;
      const t = db.timetable.find(time => time.id === a.timetable_id);
      const sub = t ? db.subjects.find(subj => subj.id === t.subject_id) : null;

      csv += `"${u ? u.full_name : 'Unknown'}","${s ? s.roll_number : ''}","${d ? d.code : ''}","${sub ? sub.name : ''}","${a.date}","${a.time}","${a.recognition_confidence}%","${a.status}"\n`;
    });

    exportToCSV(csv, "FaceAttend_Filtered_Report.csv");
  }

  // =========================================================
  // 10. REAL-TIME SYSTEM NOTIFICATIONS VIEW
  // =========================================================
  function renderNotificationsView(container) {
    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>System Alerts Feed</h1>
          <p>Important log incidents, network changes, and low attendance notifications</p>
        </div>
        <div>
          <button class="btn-secondary" id="btn-mark-all-read">Clear All Unread</button>
        </div>
      </div>

      <div class="panel-card">
        <div class="activity-list" id="notif-full-feed">
          <!-- Dynamic -->
        </div>
      </div>
    `;

    populateNotificationsList();

    document.getElementById('btn-mark-all-read').addEventListener('click', () => {
      const db = supabase.getDb();
      db.notifications.forEach(n => n.is_read = true);
      supabase.saveDb(db);
      showToast('Notifications marked read', 'success');
      populateNotificationsList();
    });
  }

  function populateNotificationsList() {
    const listContainer = document.getElementById('notif-full-feed');
    const notifs = getNotifications().reverse(); // Show recent first

    listContainer.innerHTML = '';

    if (notifs.length === 0) {
      listContainer.innerHTML = `<p class="activity-text" style="text-align:center; padding: 30px;">Your alerts inbox is empty.</p>`;
      return;
    }

    notifs.forEach(n => {
      let icon = 'info';
      let badgeClass = 'user';

      if (n.type.includes('Low')) { icon = 'alert-triangle'; badgeClass = 'corrected'; }
      if (n.type.includes('Camera')) { icon = 'video-off'; badgeClass = 'camera'; }
      if (n.type.includes('Marked')) { icon = 'check-circle'; badgeClass = 'marked'; }

      const dateFormatted = new Date(n.created_at).toLocaleString();

      const div = document.createElement('div');
      div.className = `activity-item ${n.is_read ? 'read-alert' : ''}`;
      div.style.opacity = n.is_read ? '0.6' : '1';
      div.innerHTML = `
        <div class="activity-badge ${badgeClass}"><i data-lucide="${icon}"></i></div>
        <div class="activity-details">
          <p class="activity-text" style="font-weight: ${n.is_read ? 'normal' : 'bold'}">${n.title}</p>
          <p class="activity-text" style="font-size:0.85rem; color:var(--text-secondary); margin-top:4px;">${n.message}</p>
          <p class="activity-time">${dateFormatted}</p>
        </div>
      `;
      listContainer.appendChild(div);
    });

    lucide.createIcons();
  }

  function getNotifications() {
    const db = supabase.getDb();
    // In actual RLS filters notifications by user_id
    // For local mockup we show notifications matching role/users
    if (state.currentRole === 'Student') {
      const s = db.students.find(stud => stud.user_id === state.currentUser.id);
      return s ? db.notifications.filter(n => n.user_id === s.user_id) : [];
    } else if (state.currentRole === 'Faculty') {
      return db.notifications.filter(n => n.user_id === 'u_fac1' || n.type.includes('Low'));
    } else {
      // Admins see all logs
      return db.notifications;
    }
  }

  // =========================================================
  // 11. AI CCTV EVENT STREAM SIMULATOR PANEL
  // =========================================================
  function renderCctvSimulator(container) {
    const db = supabase.getDb();

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>CCTV Face Recognition Simulator</h1>
          <p>Interact with simulated IP cameras and trigger external face recognition API events</p>
        </div>
      </div>

      <div class="simulator-layout">
        <!-- Cameras Grid Layout Frame -->
        <div class="cctv-grid">
          <!-- Room 101 CCTV -->
          <div class="cctv-channel active">
            <div class="cctv-hud">
              <span class="camera-status-dot online"></span>
              REC CCTV-LH101-FRONT
            </div>
            <div class="cctv-placeholder" style="background-image: url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80')">
              <div class="cctv-tint"></div>
              <div class="cctv-scanlines"></div>
              
              <!-- Scan overlay indicator -->
              <div class="face-scan-box" id="scanbox-cam1">
                <div class="face-scan-label" id="scanlabel-cam1">Recognizing...</div>
              </div>
            </div>
            <div class="cctv-timestamp" id="cctv-time-1">19:10:36</div>
          </div>

          <!-- Lab 3 CCTV -->
          <div class="cctv-channel">
            <div class="cctv-hud">
              <span class="camera-status-dot online"></span>
              REC CCTV-CLAB3-BACK
            </div>
            <div class="cctv-placeholder" style="background-image: url('https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=600&q=80')">
              <div class="cctv-tint"></div>
              <div class="cctv-scanlines"></div>
              
              <div class="face-scan-box" id="scanbox-cam2">
                <div class="face-scan-label" id="scanlabel-cam2">Recognizing...</div>
              </div>
            </div>
            <div class="cctv-timestamp" id="cctv-time-2">19:10:36</div>
          </div>

          <!-- Seminar Hall B (Offline) -->
          <div class="cctv-channel">
            <div class="cctv-hud">
              <span class="camera-status-dot offline"></span>
              CCTV-SEMB-DOME
            </div>
            <div class="cctv-connection-overlay">
              <i data-lucide="video-off" style="width:32px; height:32px; color:var(--status-offline)"></i>
              <span>NO SIGNAL (OFFLINE)</span>
            </div>
            <div class="cctv-scanlines"></div>
          </div>

          <!-- Front Gate (Connecting) -->
          <div class="cctv-channel">
            <div class="cctv-hud">
              <span class="camera-status-dot connecting"></span>
              CCTV-MAIN-GATE-1
            </div>
            <div class="cctv-connection-overlay">
              <i data-lucide="loader-2" class="spin-icon" style="width:32px; height:32px; color:var(--status-connecting)"></i>
              <span>CONNECTING PORT FEED...</span>
            </div>
            <div class="cctv-scanlines"></div>
          </div>
        </div>

        <!-- AI Control Trigger Form Box -->
        <div class="sim-trigger-panel">
          <h3 style="font-family:var(--font-heading); font-size:1.1rem; border-bottom:1px solid var(--border-color); padding-bottom:12px; margin-bottom:20px;">
            Trigger Face Recognition Event
          </h3>
          <p style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:15px;">
            Simulate the external AI face recognition module detecting a registered student card ID in classroom view.
          </p>

          <form id="frm-simulate-ai">
            <div class="form-group" style="margin-bottom:15px;">
              <label>Select Target Student</label>
              <select class="filter-control" name="student_id" required style="width:100%;">
                ${db.students.map(s => {
                  const u = db.users.find(usr => usr.id === s.user_id);
                  return `<option value="${s.id}">${u ? u.full_name : ''} (${s.roll_number})</option>`;
                }).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:15px;">
              <label>Select CCTV Stream Node</label>
              <select class="filter-control" name="camera_id" id="sim-camera-select" required style="width:100%;">
                <option value="cam1">CCTV-LH101-FRONT (Room 101)</option>
                <option value="cam2">CCTV-CLAB3-BACK (Lab 3)</option>
              </select>
            </div>

            <div class="form-grid" style="grid-template-columns: 1fr 1fr; margin-bottom: 20px;">
              <div class="form-group">
                <label>Date</label>
                <input type="date" class="filter-control" name="date" id="sim-date">
              </div>
              <div class="form-group">
                <label>Time</label>
                <input type="time" class="filter-control" name="time" id="sim-time">
              </div>
            </div>

            <div class="form-group" style="margin-bottom:20px;">
              <label>AI Confidence Score (%)</label>
              <input type="number" class="filter-control" name="confidence" min="50" max="100" value="94" style="width:100%;">
            </div>

            <button type="submit" class="btn-primary" style="width:100%;">
              <i data-lucide="cpu"></i> Fire Recognition Event
            </button>
          </form>
        </div>
      </div>
    `;

    // Initialize inputs to current time
    const now = new Date();
    document.getElementById('sim-date').value = now.toISOString().split('T')[0];
    
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('sim-time').value = `${hrs}:${mins}`;

    // Timestamps update ticks
    const updateTimeTick = () => {
      const t1 = document.getElementById('cctv-time-1');
      const t2 = document.getElementById('cctv-time-2');
      if (t1 && t2) {
        const timeStr = new Date().toLocaleTimeString();
        t1.textContent = timeStr;
        t2.textContent = timeStr;
      }
    };
    const clockInterval = setInterval(updateTimeTick, 1000);

    // Save interval clear handle
    const contentBody = document.getElementById('content-body');
    const observer = new MutationObserver((mutationsList, observer) => {
      clearInterval(clockInterval);
      observer.disconnect();
    });
    observer.observe(contentBody, { childList: true });

    // Handle Form Submit Event
    document.getElementById('frm-simulate-ai').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      
      const studentId = fd.get('student_id');
      const cameraXmlId = fd.get('camera_id');
      const date = fd.get('date');
      const time = fd.get('time');
      const conf = parseFloat(fd.get('confidence'));

      processAiRecognitionEvent(studentId, cameraXmlId, date, time, conf);
    });

    lucide.createIcons();
  }

  function processAiRecognitionEvent(studentId, cameraXmlId, date, time, conf) {
    const dbState = supabase.getDb();
    
    // Find Student
    const student = dbState.students.find(s => s.id === studentId);
    const userObj = student ? dbState.users.find(u => u.id === student.user_id) : null;
    
    // Fetch target Camera Details
    const camera = dbState.cameras.find(c => c.id === cameraXmlId);
    if (!camera) return;

    // Trigger overlay bounding box animation in simulator
    const scanbox = document.getElementById(`scanbox-${cameraXmlId}`);
    const scanlabel = document.getElementById(`scanlabel-${cameraXmlId}`);
    if (scanbox && scanlabel) {
      // Pick random bounding coordinates for visual flair
      const randomTop = Math.floor(25 + Math.random() * 40);
      const randomLeft = Math.floor(25 + Math.random() * 50);
      
      scanbox.style.top = `${randomTop}%`;
      scanbox.style.left = `${randomLeft}%`;
      scanbox.style.display = 'block';
      scanlabel.textContent = 'SCANNING...';

      setTimeout(() => {
        scanlabel.textContent = `${userObj?.full_name || 'Student'} (${conf}%)`;
        
        setTimeout(() => {
          scanbox.style.display = 'none';
        }, 3000);
      }, 1200);
    }

    // AI Engine Check: Verify if attendance is valid based on Lecture Schedules (timetable)
    // Rule: Attendance should only be accepted during scheduled lecture hours.
    // Let's resolve the lecture timetable for this classroom/camera at the given time/day.
    const dayOfWeekName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    
    // Find scheduled lectures for the camera on this day
    const scheduledLectures = dbState.timetable.filter(t => 
      t.camera_id === cameraXmlId && 
      t.day_of_week === dayOfWeekName
    );

    // Verify if simulated event time falls within slot boundaries (start_time <= event_time <= end_time)
    const eventTimeMinutes = parseTimeToMinutes(time);
    
    const activeLecture = scheduledLectures.find(l => {
      const startMin = parseTimeToMinutes(l.start_time);
      const endMin = parseTimeToMinutes(l.end_time);
      return eventTimeMinutes >= startMin && eventTimeMinutes <= endMin;
    });

    if (!activeLecture) {
      showToast(`AI Event Rejected: No active lecture scheduled on ${camera.name} at ${time}.`, 'warning');
      
      // Log audit
      dbState.audit_logs.push({
        id: 'aud_' + Math.random().toString(36).substring(2, 11),
        user_id: null,
        action: 'AI_RECOGNITION_REJECTED',
        details: `Face detected for student "${userObj?.full_name}" but rejected. Reason: No scheduled lecture found for classroom at this time.`,
        ip_address: '127.0.0.1 (API Gateway)',
        created_at: new Date().toISOString()
      });
      supabase.saveDb(dbState);
      return;
    }

    // Check for duplicate attendance record
    const exists = dbState.attendance.find(a => 
      a.student_id === studentId && 
      a.timetable_id === activeLecture.id && 
      a.date === date
    );

    if (exists) {
      showToast(`AI Event Ignored: Student ${userObj?.full_name} already marked present.`, 'warning');
      return;
    }

    // SUCCESS! Mark attendance automatically
    // Determine Late status (if event time is more than 15 mins after class start time)
    const lectureStartMinutes = parseTimeToMinutes(activeLecture.start_time);
    const status = (eventTimeMinutes - lectureStartMinutes > 15) ? 'Late' : 'Present';

    const newAttendance = {
      id: 'att_' + Math.random().toString(36).substring(2, 11),
      student_id: studentId,
      timetable_id: activeLecture.id,
      date: date,
      time: time,
      camera_id: cameraXmlId,
      recognition_confidence: conf,
      status: status
    };

    dbState.attendance.push(newAttendance);

    // Log transaction
    dbState.audit_logs.push({
      id: 'aud_' + Math.random().toString(36).substring(2, 11),
      user_id: null,
      action: 'AI_ATTENDANCE_MARKED',
      details: `Successfully recognized student "${userObj?.full_name}" (Confidence: ${conf}%) on camera "${camera.name}" and marked status as "${status}".`,
      ip_address: '127.0.0.1 (AI Webhook)',
      created_at: new Date().toISOString()
    });

    // Create notifications for Student, Faculty, and Admin
    const subj = dbState.subjects.find(s => s.id === activeLecture.subject_id);

    // Notify Student
    dbState.notifications.push({
      id: 'n_' + Math.random().toString(36).substring(2, 11),
      user_id: student.user_id,
      title: 'Attendance Marked Automatically',
      message: `Your face was recognized in "${subj?.name}" room camera. Status: ${status} (Confidence: ${conf}%).`,
      type: 'Attendance Marked',
      is_read: false,
      created_at: new Date().toISOString()
    });

    // Notify Faculty
    const facProfile = dbState.faculty.find(f => f.id === activeLecture.faculty_id);
    if (facProfile) {
      dbState.notifications.push({
        id: 'n_' + Math.random().toString(36).substring(2, 11),
        user_id: facProfile.user_id,
        title: 'Attendance Logged by CCTV AI',
        message: `Student "${userObj?.full_name}" was logged as "${status}" during your class "${subj?.name}".`,
        type: 'Attendance Marked',
        is_read: false,
        created_at: new Date().toISOString()
      });
    }

    supabase.saveDb(dbState);
    showToast(`CCTV AI: Marked "${userObj?.full_name}" as ${status} (${conf}%)`, 'success');
  }

  function parseTimeToMinutes(timeStr) {
    const [h, m] = timeStr.split(':');
    return parseInt(h) * 60 + parseInt(m);
  }

  // =========================================================
  // 12. POPUP MODALS FOR ADD/EDIT DIALOGS
  // =========================================================

  // A. STUDENT REGISTRATION FORM MODAL
  function openStudentFormModal(editStudentId = null) {
    const db = supabase.getDb();
    let student = null;
    let user = null;

    if (editStudentId) {
      student = db.students.find(s => s.id === editStudentId);
      user = student ? db.users.find(u => u.id === student.user_id) : null;
    }

    const modal = document.getElementById('modal-overlay');
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 650px;">
        <div class="modal-header">
          <h2>${editStudentId ? 'Edit Student Details' : 'Register New Student Admission'}</h2>
          <button class="modal-close" id="btn-close-modal"><i data-lucide="x"></i></button>
        </div>
        <form id="frm-student-admission">
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group">
                <label>Student ID (Card Number)</label>
                <input type="text" name="student_id" placeholder="e.g. STU2026101" required value="${student ? student.student_id : ''}">
              </div>
              <div class="form-group">
                <label>Roll Number</label>
                <input type="text" name="roll_number" placeholder="e.g. CSE-24-055" required value="${student ? student.roll_number : ''}">
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label>Full Name</label>
                <input type="text" name="full_name" placeholder="First and last name" required value="${user ? user.full_name : ''}">
              </div>
              <div class="form-group">
                <label>Email Address</label>
                <input type="email" name="email" placeholder="e.g. email@iut.edu" required value="${user ? user.email : ''}">
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label>Phone Number</label>
                <input type="tel" name="phone_number" placeholder="+1 555-0000" value="${user ? user.phone_number || '' : ''}">
              </div>
              <div class="form-group">
                <label>Date of Birth</label>
                <input type="date" name="date_of_birth" required value="${student ? student.date_of_birth : ''}">
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label>Department</label>
                <select name="department_id" required>
                  ${db.departments.map(d => `<option value="${d.id}" ${student && student.department_id === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Course</label>
                <select name="course_id" required>
                  ${db.courses.map(c => `<option value="${c.id}" ${student && student.course_id === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-grid" style="grid-template-columns: 1fr 1fr 1fr;">
              <div class="form-group">
                <label>Semester</label>
                <select name="semester_id" required>
                  ${db.semesters.map(s => `<option value="${s.id}" ${student && student.semester_id === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Section</label>
                <select name="section_id" required>
                  ${db.sections.map(s => `<option value="${s.id}" ${student && student.section_id === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Academic Year</label>
                <input type="text" name="academic_year" placeholder="2025-2026" required value="${student ? student.academic_year : '2025-2026'}">
              </div>
            </div>

            <div class="form-group" style="margin-bottom:15px;">
              <label>Gender</label>
              <select name="gender" required>
                <option value="Male" ${student && student.gender === 'Male' ? 'selected' : ''}>Male</option>
                <option value="Female" ${student && student.gender === 'Female' ? 'selected' : ''}>Female</option>
                <option value="Other" ${student && student.gender === 'Other' ? 'selected' : ''}>Other</option>
                <option value="Prefer not to say" ${student && student.gender === 'Prefer not to say' ? 'selected' : ''}>Prefer not to say</option>
              </select>
            </div>

            <!-- Face Images Uploader Box -->
            <div class="form-group">
              <label>Face Biometric Photos (Require 5 to 20 images for AI training)</label>
              <div class="face-upload-container" id="face-dropzone">
                <div class="face-upload-icon"><i data-lucide="camera"></i></div>
                <div class="face-upload-text">Drag and drop images here, or <strong>browse local folders</strong></div>
                <div style="font-size:0.75rem; color:var(--text-muted); margin-top:4px;">Supported formats: JPG, PNG (Min resolution: 400x400)</div>
              </div>
              
              <!-- Preview Grid -->
              <div class="face-grid" id="modal-face-previews">
                <!-- JavaScript appends previews here -->
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" id="btn-cancel-modal">Cancel</button>
            <button type="submit" class="btn-primary">${editStudentId ? 'Update Admission' : 'Register Student'}</button>
          </div>
        </form>
      </div>
    `;

    modal.classList.add('active');
    lucide.createIcons();

    // Bind local state for uploaded images in modal session
    let sessionImages = [];
    if (editStudentId) {
      // Find existing images URL
      sessionImages = db.face_images.filter(img => img.student_id === editStudentId).map(img => img.image_url);
      renderBiometricPreviews(sessionImages);
    }

    function renderBiometricPreviews(urls) {
      const grid = document.getElementById('modal-face-previews');
      grid.innerHTML = '';
      urls.forEach((url, index) => {
        const item = document.createElement('div');
        item.className = 'face-preview-card';
        item.innerHTML = `
          <img src="${url}">
          <button type="button" class="face-preview-delete" data-idx="${index}">×</button>
        `;
        grid.appendChild(item);
      });

      // Hook delete previews
      grid.querySelectorAll('.face-preview-delete').forEach(delBtn => {
        delBtn.addEventListener('click', () => {
          const idx = parseInt(delBtn.getAttribute('data-idx'));
          sessionImages.splice(idx, 1);
          renderBiometricPreviews(sessionImages);
        });
      });
    }

    // Mock dropzone upload handler
    document.getElementById('face-dropzone').addEventListener('click', () => {
      // Simulate file upload choice by appending random mock faces
      const mocks = [
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
      ];
      
      const randomFace = mocks[Math.floor(Math.random() * mocks.length)];
      sessionImages.push(randomFace);
      renderBiometricPreviews(sessionImages);
      showToast('Face photo uploaded successfully', 'success');
    });

    const closeModal = () => modal.classList.remove('active');
    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);

    // Form Submit
    document.getElementById('frm-student-admission').addEventListener('submit', (e) => {
      e.preventDefault();
      
      const fd = new FormData(e.target);
      const email = fd.get('email');
      const fullName = fd.get('full_name');
      const phone = fd.get('phone_number');
      const studentIdCode = fd.get('student_id');
      const roll = fd.get('roll_number');
      const dob = fd.get('date_of_birth');
      const dept = fd.get('department_id');
      const course = fd.get('course_id');
      const sem = fd.get('semester_id');
      const sec = fd.get('section_id');
      const acYear = fd.get('academic_year');
      const gender = fd.get('gender');

      if (sessionImages.length < 5) {
        alert('You must provide at least 5 facial photos for biometric verification templates.');
        return;
      }

      const dbState = supabase.getDb();

      if (editStudentId) {
        // Edit existing student details
        const std = dbState.students.find(s => s.id === editStudentId);
        std.student_id = studentIdCode;
        std.roll_number = roll;
        std.date_of_birth = dob;
        std.department_id = dept;
        std.course_id = course;
        std.semester_id = sem;
        std.section_id = sec;
        std.academic_year = acYear;
        std.gender = gender;

        // Edit user profile mapping
        const usr = dbState.users.find(u => u.id === std.user_id);
        usr.full_name = fullName;
        usr.email = email;
        usr.phone_number = phone;

        // Sync face images
        dbState.face_images = dbState.face_images.filter(img => img.student_id !== editStudentId);
        sessionImages.forEach((imgUrl, i) => {
          dbState.face_images.push({
            id: `face_${editStudentId}_${i}_upd`,
            student_id: editStudentId,
            image_url: imgUrl
          });
        });

        // Audit Log
        dbState.audit_logs.push({
          id: 'aud_' + Math.random().toString(36).substring(2, 11),
          user_id: state.currentUser.id,
          action: 'STUDENT_UPDATE',
          details: `Updated info and face biometrics for student ${fullName} (${roll})`,
          ip_address: '192.168.1.45',
          created_at: new Date().toISOString()
        });

        supabase.saveDb(dbState);
        showToast('Student information updated successfully', 'success');
      } 
      else {
        // Register brand new student
        const newUserId = 'u_' + Math.random().toString(36).substring(2, 11);
        const newStudentId = 'std_' + Math.random().toString(36).substring(2, 11);

        // Add user table record
        dbState.users.push({
          id: newUserId,
          email: email,
          full_name: fullName,
          phone_number: phone,
          profile_image_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
        });

        // Add role mapping
        dbState.user_roles.push({ user_id: newUserId, role_id: 'r4' }); // student role

        // Add Student record
        dbState.students.push({
          id: newStudentId,
          user_id: newUserId,
          student_id: studentIdCode,
          roll_number: roll,
          department_id: dept,
          course_id: course,
          semester_id: sem,
          section_id: sec,
          academic_year: acYear,
          gender: gender,
          date_of_birth: dob
        });

        // Add face images mappings
        sessionImages.forEach((imgUrl, i) => {
          dbState.face_images.push({
            id: `face_${newStudentId}_${i}`,
            student_id: newStudentId,
            image_url: imgUrl
          });
        });

        // Audit Log
        dbState.audit_logs.push({
          id: 'aud_' + Math.random().toString(36).substring(2, 11),
          user_id: state.currentUser.id,
          action: 'STUDENT_ADMISSION',
          details: `Admitted new student ${fullName} (${roll}) and stored ${sessionImages.length} face images in Supabase Storage.`,
          ip_address: '192.168.1.45',
          created_at: new Date().toISOString()
        });

        supabase.saveDb(dbState);
        showToast('Student admission successfully logged!', 'success');
      }

      closeModal();
      // If we are currently on the students list, reload tables
      if (state.activeView === 'students') {
        populateStudentsTable();
      } else {
        renderView();
      }
    });
  }

  // B. STUDENT DETAILED PROFILE MODAL VIEW
  function openStudentProfileModal(studentId) {
    const db = supabase.getDb();
    const student = db.students.find(s => s.id === studentId);
    if (!student) return;

    const user = db.users.find(u => u.id === student.user_id);
    const dept = db.departments.find(d => d.id === student.department_id);
    const course = db.courses.find(c => c.id === student.course_id);
    const sem = db.semesters.find(s => s.id === student.semester_id);
    const sec = db.sections.find(s => s.id === student.section_id);

    const faceImages = db.face_images.filter(img => img.student_id === studentId);

    const modal = document.getElementById('modal-overlay');
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 680px;">
        <div class="modal-header">
          <h2>Student Admission Profile</h2>
          <button class="modal-close" id="btn-close-modal"><i data-lucide="x"></i></button>
        </div>
        <div class="modal-body" style="display:flex; flex-direction:column; gap:24px;">
          <!-- Top Row Avatar/Info Card -->
          <div style="display:flex; gap:20px; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:20px;">
            <img src="${user ? user.profile_image_url : ''}" style="width:90px; height:90px; border-radius:50%; border:3px solid var(--gold-primary); object-fit:cover;">
            <div>
              <h3 style="font-family:var(--font-heading); font-size:1.4rem;">${user ? user.full_name : ''}</h3>
              <p style="color:var(--gold-primary); font-weight:600; font-size:0.9rem;">Roll No: ${student.roll_number}</p>
              <p style="color:var(--text-secondary); font-size:0.8rem; margin-top:2px;">Student ID: ${student.student_id}</p>
            </div>
          </div>

          <!-- Technical Grid parameters -->
          <div class="form-grid" style="grid-template-columns: 1fr 1fr;">
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Department</p>
              <p style="font-weight:600; font-size:0.95rem; margin-top:2px;">${dept ? dept.name : 'N/A'}</p>
            </div>
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Course / Degree</p>
              <p style="font-weight:600; font-size:0.95rem; margin-top:2px;">${course ? course.name : 'N/A'}</p>
            </div>
          </div>

          <div class="form-grid" style="grid-template-columns: 1fr 1fr 1fr;">
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Semester</p>
              <p style="font-weight:600; font-size:0.95rem; margin-top:2px;">${sem ? sem.name : 'N/A'}</p>
            </div>
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Class Section</p>
              <p style="font-weight:600; font-size:0.95rem; margin-top:2px;">${sec ? sec.name : 'N/A'}</p>
            </div>
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Academic Session</p>
              <p style="font-weight:600; font-size:0.95rem; margin-top:2px;">${student.academic_year}</p>
            </div>
          </div>

          <div class="form-grid" style="grid-template-columns: 1fr 1fr 1fr;">
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Email ID</p>
              <p style="font-size:0.9rem; margin-top:2px;">${user ? user.email : 'N/A'}</p>
            </div>
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Phone Number</p>
              <p style="font-size:0.9rem; margin-top:2px;">${user ? user.phone_number || 'N/A' : 'N/A'}</p>
            </div>
            <div>
              <p style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">Gender / Birthdate</p>
              <p style="font-size:0.9rem; margin-top:2px;">${student.gender} | ${student.date_of_birth}</p>
            </div>
          </div>

          <!-- Face Storage Biometrics -->
          <div>
            <h4 style="font-family:var(--font-heading); font-size:0.9rem; margin-bottom:12px; color:var(--gold-primary);">Enrolled CCTV Face Templates</h4>
            <div class="face-grid">
              ${faceImages.map(img => `<div class="face-preview-card"><img src="${img.image_url}"></div>`).join('')}
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-primary" id="btn-close-modal-footer">Done</button>
        </div>
      </div>
    `;

    modal.classList.add('active');
    lucide.createIcons();

    const closeModal = () => modal.classList.remove('active');
    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('btn-close-modal-footer').addEventListener('click', closeModal);
  }

  // C. CAMERA CONFIGURATION FORM MODAL
  function openCameraFormModal(editCamId = null) {
    const db = supabase.getDb();
    let cam = null;

    if (editCamId) {
      cam = db.cameras.find(c => c.id === editCamId);
    }

    const modal = document.getElementById('modal-overlay');
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>${editCamId ? 'Edit CCTV Configuration' : 'Register CCTV IP Node'}</h2>
          <button class="modal-close" id="btn-close-modal"><i data-lucide="x"></i></button>
        </div>
        <form id="frm-camera-register">
          <div class="modal-body">
            <div class="form-group" style="margin-bottom:15px;">
              <label>Camera Node Name</label>
              <input type="text" name="name" placeholder="e.g. CCTV-LH101-FRONT" required value="${cam ? cam.name : ''}">
            </div>

            <div class="form-grid" style="margin-bottom:15px;">
              <div class="form-group">
                <label>Location Building</label>
                <input type="text" name="building" placeholder="e.g. Tesla Building" required value="${cam ? cam.building : ''}">
              </div>
              <div class="form-group">
                <label>Location Floor</label>
                <input type="text" name="floor" placeholder="e.g. 3rd Floor" required value="${cam ? cam.floor : ''}">
              </div>
            </div>

            <div class="form-group" style="margin-bottom:15px;">
              <label>Map to Classroom</label>
              <select name="classroom_id">
                <option value="">(Standalone Gate / Entrance)</option>
                ${db.classrooms.map(r => `<option value="${r.id}" ${cam && cam.classroom_id === r.id ? 'selected' : ''}>${r.name} (${r.building})</option>`).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:15px;">
              <label>Network RTSP Stream URL</label>
              <input type="text" name="rtsp_url" placeholder="rtsp://admin:secret@192.168.10.151:554/stream1" required value="${cam ? cam.rtsp_url : ''}">
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label>Administrative Status</label>
                <select name="is_enabled">
                  <option value="true" ${cam && cam.is_enabled ? 'selected' : ''}>Enabled (Capturing Streams)</option>
                  <option value="false" ${cam && !cam.is_enabled ? 'selected' : ''}>Disabled (Offline)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Operational Status</label>
                <select name="status">
                  <option value="Online" ${cam && cam.status === 'Online' ? 'selected' : ''}>Online</option>
                  <option value="Offline" ${cam && cam.status === 'Offline' ? 'selected' : ''}>Offline</option>
                  <option value="Connecting" ${cam && cam.status === 'Connecting' ? 'selected' : ''}>Connecting</option>
                  <option value="Maintenance" ${cam && cam.status === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
                </select>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" id="btn-cancel-modal">Cancel</button>
            <button type="submit" class="btn-primary">${editCamId ? 'Save Configuration' : 'Register Node'}</button>
          </div>
        </form>
      </div>
    `;

    modal.classList.add('active');
    lucide.createIcons();

    const closeModal = () => modal.classList.remove('active');
    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);

    document.getElementById('frm-camera-register').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);

      const dbState = supabase.getDb();

      if (editCamId) {
        const camera = dbState.cameras.find(c => c.id === editCamId);
        camera.name = fd.get('name');
        camera.building = fd.get('building');
        camera.floor = fd.get('floor');
        camera.classroom_id = fd.get('classroom_id') || null;
        camera.rtsp_url = fd.get('rtsp_url');
        camera.is_enabled = fd.get('is_enabled') === 'true';
        camera.status = fd.get('status');

        // Audit Log
        dbState.audit_logs.push({
          id: 'aud_' + Math.random().toString(36).substring(2, 11),
          user_id: state.currentUser.id,
          action: 'CAMERA_UPDATE',
          details: `Updated CCTV parameters for node: ${camera.name}`,
          ip_address: '192.168.1.45',
          created_at: new Date().toISOString()
        });

        supabase.saveDb(dbState);
        showToast('Camera parameters saved', 'success');
      } 
      else {
        const newCam = {
          id: 'cam_' + Math.random().toString(36).substring(2, 11),
          name: fd.get('name'),
          building: fd.get('building'),
          floor: fd.get('floor'),
          classroom_id: fd.get('classroom_id') || null,
          rtsp_url: fd.get('rtsp_url'),
          is_enabled: fd.get('is_enabled') === 'true',
          status: fd.get('status'),
          last_connected_time: new Date().toISOString()
        };

        dbState.cameras.push(newCam);

        // Audit Log
        dbState.audit_logs.push({
          id: 'aud_' + Math.random().toString(36).substring(2, 11),
          user_id: state.currentUser.id,
          action: 'CAMERA_REGISTER',
          details: `Registered new CCTV IP endpoint: ${newCam.name} [RTSP: ${newCam.rtsp_url}]`,
          ip_address: '192.168.1.45',
          created_at: new Date().toISOString()
        });

        supabase.saveDb(dbState);
        showToast('CCTV camera successfully registered', 'success');
      }

      closeModal();
      if (state.activeView === 'cameras') populateCamerasTable();
      else renderView();
    });
  }

  // D. TIMETABLE SCHEDULE FORM MODAL
  function openTimetableFormModal() {
    const db = supabase.getDb();
    const modal = document.getElementById('modal-overlay');

    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Create Lecture Schedule Slot</h2>
          <button class="modal-close" id="btn-close-modal"><i data-lucide="x"></i></button>
        </div>
        <form id="frm-timetable-add">
          <div class="modal-body">
            <div class="form-group" style="margin-bottom:15px;">
              <label>Select Course Subject</label>
              <select name="subject_id" required style="width:100%;">
                ${db.subjects.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:15px;">
              <label>Assign Lecture Instructor (Faculty)</label>
              <select name="faculty_id" required style="width:100%;">
                ${db.faculty.map(f => {
                  const u = db.users.find(usr => usr.id === f.user_id);
                  return `<option value="${f.id}">${u ? u.full_name : 'Instructor'} - ${f.designation}</option>`;
                }).join('')}
              </select>
            </div>

            <div class="form-grid" style="margin-bottom:15px;">
              <div class="form-group">
                <label>Classroom Mapping</label>
                <select name="classroom_id" required>
                  ${db.classrooms.map(r => `<option value="${r.id}">${r.name} (${r.building})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Camera Node Mapping</label>
                <select name="camera_id" required>
                  ${db.cameras.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-grid" style="margin-bottom:15px;">
              <div class="form-group">
                <label>Class Semester</label>
                <select name="semester_id" required>
                  ${db.semesters.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Class Section</label>
                <select name="section_id" required>
                  ${db.sections.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:15px;">
              <label>Weekday</label>
              <select name="day_of_week" required style="width:100%;">
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>

            <div class="form-grid">
              <div class="form-group">
                <label>Start Time</label>
                <input type="time" name="start_time" required value="09:00">
              </div>
              <div class="form-group">
                <label>End Time</label>
                <input type="time" name="end_time" required value="10:30">
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" id="btn-cancel-modal">Cancel</button>
            <button type="submit" class="btn-primary">Create Schedule</button>
          </div>
        </form>
      </div>
    `;

    modal.classList.add('active');
    lucide.createIcons();

    const closeModal = () => modal.classList.remove('active');
    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);

    document.getElementById('frm-timetable-add').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);

      const newSched = {
        id: 't_' + Math.random().toString(36).substring(2, 11),
        subject_id: fd.get('subject_id'),
        faculty_id: fd.get('faculty_id'),
        classroom_id: fd.get('classroom_id'),
        camera_id: fd.get('camera_id'),
        day_of_week: fd.get('day_of_week'),
        start_time: fd.get('start_time'),
        end_time: fd.get('end_time'),
        academic_year: '2025-2026',
        semester_id: fd.get('semester_id'),
        section_id: fd.get('section_id')
      };

      const dbState = supabase.getDb();
      dbState.timetable.push(newSched);
      supabase.saveDb(dbState);

      showToast('Timetable schedule slot added successfully', 'success');
      closeModal();
      if (state.activeView === 'timetable') populateTimetableGrid();
      else renderView();
    });
  }

  // E. STUDENT SELF PROFILE DETAIL UPDATE VIEW
  function renderStudentProfileUpdate(container) {
    const db = supabase.getDb();
    const student = db.students.find(s => s.user_id === state.currentUser.id) || db.students[0];
    const user = db.users.find(u => u.id === student.user_id);

    container.innerHTML = `
      <div class="view-header">
        <div class="view-title">
          <h1>My Profile Settings</h1>
          <p>Configure personal contact credentials and edit avatar icons</p>
        </div>
      </div>

      <div class="panel-card" style="max-width: 600px; margin: 0 auto;">
        <div class="panel-header" style="justify-content: center; flex-direction: column; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 20px;">
          <img src="${user ? user.profile_image_url : ''}" style="width: 100px; height: 100px; border-radius: 50%; border: 3px solid var(--gold-primary); object-fit: cover; margin-bottom: 15px;">
          <button class="btn-secondary" id="btn-change-avatar" style="padding: 6px 12px; font-size: 0.75rem;"><i data-lucide="edit"></i> Change Avatar</button>
        </div>
        <form id="frm-student-self-update" style="margin-top:20px;">
          <div class="form-group" style="margin-bottom:15px;">
            <label>Full Name</label>
            <input type="text" value="${user?.full_name || ''}" disabled style="background-color:rgba(255,255,255,0.01); cursor:not-allowed;">
            <small style="color:var(--text-muted); margin-top:2px;">Name corrections require admin approval.</small>
          </div>
          
          <div class="form-group" style="margin-bottom:15px;">
            <label>Contact Email Address</label>
            <input type="email" name="email" value="${user?.email || ''}" required style="width:100%;">
          </div>

          <div class="form-group" style="margin-bottom:20px;">
            <label>Phone Number</label>
            <input type="tel" name="phone" value="${user?.phone_number || ''}" style="width:100%;">
          </div>

          <button type="submit" class="btn-primary" style="width:100%;">Save Profiles Details</button>
        </form>
      </div>
    `;

    document.getElementById('frm-student-self-update').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const email = fd.get('email');
      const phone = fd.get('phone');

      const dbState = supabase.getDb();
      const dbUser = dbState.users.find(u => u.id === state.currentUser.id);
      if (dbUser) {
        dbUser.email = email;
        dbUser.phone_number = phone;
        supabase.saveDb(dbState);
        
        // Refresh local session storage
        state.currentUser.email = email;
        state.currentUser.phone_number = phone;
        const session = supabase.auth.getSession();
        session.user.email = email;
        session.user.phone_number = phone;
        localStorage.setItem(supabase.authKey, JSON.stringify(session));

        showToast('Profile parameters updated successfully', 'success');
        renderAppHeader();
        renderView();
      }
    });

    document.getElementById('btn-change-avatar').addEventListener('click', () => {
      // Simulate file upload
      const images = [
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80'
      ];
      const randomAvatar = images[Math.floor(Math.random() * images.length)];

      const dbState = supabase.getDb();
      const dbUser = dbState.users.find(u => u.id === state.currentUser.id);
      if (dbUser) {
        dbUser.profile_image_url = randomAvatar;
        supabase.saveDb(dbState);

        state.currentUser.profile_image_url = randomAvatar;
        const session = supabase.auth.getSession();
        session.user.profile_image_url = randomAvatar;
        localStorage.setItem(supabase.authKey, JSON.stringify(session));

        showToast('Avatar icon modified successfully', 'success');
        renderAppHeader();
        renderView();
      }
    });

    lucide.createIcons();
  }

  // =========================================================
  // HELPER UTILITIES
  // =========================================================
  function renderWeeklyChart(canvasId) {
    const el = document.getElementById(canvasId);
    if (!el) return;

    // We will render beautiful custom CSS bars representing weekly average
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    
    // Calculate statistics dynamically from attendance
    const db = supabase.getDb();
    
    el.innerHTML = days.map(day => {
      // Get day matching timetable
      const fullDayName = { 'Mon': 'Monday', 'Tue': 'Tuesday', 'Wed': 'Wednesday', 'Thu': 'Thursday', 'Fri': 'Friday' }[day];
      const lecturesOnDay = db.timetable.filter(t => t.day_of_week === fullDayName).map(t => t.id);

      const recordsOnDay = db.attendance.filter(a => lecturesOnDay.includes(a.timetable_id));
      const presents = recordsOnDay.filter(r => r.status === 'Present' || r.status === 'Late').length;
      
      const pct = recordsOnDay.length > 0 ? Math.round((presents / recordsOnDay.length) * 100) : (75 + Math.floor(Math.random() * 20));

      return `
        <div class="chart-bar-wrapper">
          <div class="chart-bar" style="height: ${pct}%;">
            <div class="chart-tooltip">${pct}% Attendance</div>
          </div>
          <span class="chart-label">${day}</span>
        </div>
      `;
    }).join('');
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'check-circle';
    if (type === 'warning') icon = 'alert-triangle';
    if (type === 'danger') icon = 'x-circle';
    if (type === 'info') icon = 'info';

    toast.innerHTML = `
      <i data-lucide="${icon}" style="width:20px; height:20px; flex-shrink:0;"></i>
      <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);
    lucide.createIcons();

    // Auto-remove toast
    setTimeout(() => {
      toast.style.transform = 'translateX(120%)';
      toast.style.transition = 'transform 0.3s ease-in';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3500);
  }

  // Export string to downloadable client file
  function exportToCSV(csvContent, filename) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Report downloaded as CSV spreadsheet', 'success');
  }

  function setupGlobalEvents() {
    // Watch Role switch in dev panel
    const devSelector = document.getElementById('dev-role-select');
    if (devSelector) {
      devSelector.value = state.currentRole;
      devSelector.addEventListener('change', (e) => {
        const newRole = e.target.value;
        state.currentRole = newRole;
        state.activeView = 'dashboard'; // Reset to home dashboard

        // Sync local storage session matching role
        const db = supabase.getDb();
        const demoUser = db.users.find(u => {
          const mapping = db.user_roles.find(ur => ur.user_id === u.id);
          const r = mapping ? db.roles.find(role => role.id === mapping.role_id) : null;
          return r && r.name === newRole;
        });

        if (demoUser) {
          const session = {
            user: {
              id: demoUser.id,
              email: demoUser.email,
              full_name: demoUser.full_name,
              phone_number: demoUser.phone_number,
              profile_image_url: demoUser.profile_image_url,
              role: newRole
            }
          };
          localStorage.setItem(supabase.authKey, JSON.stringify(session));
          state.currentUser = session.user;
        }

        renderSidebar();
        renderAppHeader();
        renderView();
        showToast(`Workspace role changed to: ${newRole}`, 'info');
      });
    }
  }

  // Expose toast wrapper globally
  window.showToast = showToast;

  // Run initial loading calls
  document.addEventListener('DOMContentLoaded', init);

})();
