# FaceAttend AI - Smart Face Recognition Attendance System
**Made By Shreenith**

FaceAttend AI is an enterprise-grade, cloud-ready SaaS web application designed for colleges and universities to automate student attendance tracking using CCTV camera feeds and an external AI face recognition service. 

Featuring a premium, responsive user interface styled with a luxurious black, white, and gold color scheme, the platform provides role-based access for Super Admins, College Admins, Faculty, and Students, complete with live CCTV stream simulations and automated log registries.

---

## 🚀 Key Features

### 👤 Role-Based Access Control (RBAC)
*   **Super Admin**: Global command center tracking multi-campus registrations, online CCTV nodes, system health, and secure global audit trails.
*   **College Admin**: Student admission profiles manager, camera directory registry, and class timetables builder.
*   **Faculty Dashboard**: Timetable listings, attendance tracking sheets, advanced filters, manual override correction forms, and CSV/Excel/PDF report exports.
*   **Student Workspace**: circular percentage gauges, subject-by-subject progress bars, warning flags for low attendance (< 75%), activity tracking, and personal settings updates.

### 📸 Student Biometric Enrollment
*   Fully functional admission forms capturing academic details (Student ID, Roll, Department, Course, Semester, Section).
*   Integrated drag-and-drop face image uploader supporting 5 to 20 reference face photos stored in Supabase storage buckets.

### 🎥 CCTV Node Manager & IP Directory
*   Register network RTSP stream endpoints mapped to specific buildings, floors, and classrooms.
*   Perform test connection checks (simulated ping operations) and monitor online/offline/connecting states.

### 🗓️ Timetable Mapping & Scheduling Rules
*   Assign subjects, classrooms, faculty, and camera endpoints.
*   Enforce time-bound attendance rules: attendance is only registered if the CCTV recognition event is fired during scheduled lecture hours.

### 🤖 CCTV AI Webhook Simulator (Developer Panel)
*   Visual CCTV grid showing live streams (Einstein Block, Lab 3, etc.) complete with video scanlines and timestamp updates.
*   "Fire Recognition Event" form allowing developers to choose a student, set camera node, specify time, and test the automatic recognition pipeline.
*   Displays real-time golden face scanning boxes on the feed and triggers green success toasts on match.

---

## 🛠️ Technology Stack

*   **Frontend**: HTML5 (Semantic Structure), Vanilla CSS3 (Custom Gold Variables, Glassmorphism, Print Layouts), ES6+ JavaScript.
*   **Production Database**: PostgreSQL (Custom views, triggers, indices, and constraints).
*   **Backend Integration**: Supabase Auth, PostgreSQL DB, Storage Buckets, and Realtime sync channels.
*   **Mock Layer**: `supabaseMock.js` stores records inside browser `localStorage` to allow 100% interactive execution without setting up live cloud credentials.

---

## 📂 Project Architecture

*   [`index.html`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/index.html) - Main single-page application structure.
*   [`styles.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/styles.css) - Premium black, white, and gold design system and animations.
*   [`app.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/app.js) - Router controller handling views, filters, dialogs, and CSV downloads.
*   [`supabaseMock.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/supabaseMock.js) - Mock Supabase client layer seeded with pre-configured student history.
*   [`schema.sql`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/schema.sql) - Production database creation script ready to deploy in the Supabase console.

---

## 🏃 How to Run the Project Locally

Since the application uses a mock database engine inside the browser, it requires **zero compilation steps** and runs out-of-the-box.

### Option 1: Open Directly
Double-click [`index.html`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/index.html) inside your explorer or run in your terminal:
```powershell
Start-Process "index.html"
```

### Option 2: Live Server in VS Code (Recommended)
1. Open the project folder in **VS Code**.
2. Install the **"Live Server"** extension (by Ritwick Dey).
3. Right-click [`index.html`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/index.html) and select **"Open with Live Server"**.
4. The dashboard will launch at `http://127.0.0.1:5500/index.html`.

---

## 🔒 Row Level Security (RLS) & Production Deploy
When moving to a live production server:
1. Set up a new project on the **Supabase Console**.
2. Open the **SQL Editor** in Supabase and paste the contents of [`schema.sql`](file:///C:/Users/HP/.gemini/antigravity/scratch/faceattend-ai/schema.sql), then click **Run** to generate tables, indices, and RLS policies.
3. Replace the local reference `supabaseMock.js` script with the official `@supabase/supabase-js` client library.
4. Input your production `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
