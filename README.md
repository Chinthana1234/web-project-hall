# Project Hall — Secure Student Project Showcase Platform

> **Assessment 2: Secure Web Application Development**  
> **Student Name**: Chinthana Sandeepa  
> **Student ID**: SE2022045  
> **Repository**: [https://github.com/Chinthana1234/web-project-hall.git](https://github.com/Chinthana1234/web-project-hall.git)  
> 
> An enterprise-grade, secure web application allowing **Students** to showcase computing projects, **Recruiters** to view and interact with projects, and **Admins** to manage users and system permissions, built with **Node.js, Express, React, PostgreSQL, OIDC Authentication, and OWASP Top 10 Security Controls**.

---

## 🌟 Key Features & Functional Requirements

1. **User Authentication & OIDC Integration**:
   - Authentication and logout using OpenID Connect (OIDC) protocols.
   - Support for Cloud Identity Providers (Google OIDC) and local OIDC provider (RS256 JWT tokens, JWKS endpoint `/api/auth/jwks.json`, Discovery endpoint `/.well-known/openid-configuration`).
   - Display authenticated user profile details: **Username, Name, Email Address, Contact Number, Organization/Faculty Name, and User Role**.

2. **Role-Based Access Control (RBAC)**:
   - **Student**: Create, update, upload thumbnails, and manage **only** their own projects.
   - **Recruiter**: Browse student project feed, view student profiles, and like projects.
   - **Admin**: Full access control over all projects, user accounts, and system permissions.

3. **OWASP Top 10 Security Mitigations**:
   - **SQL Injection Prevention**: Parameterized queries using Knex query builder.
   - **XSS Mitigation**: Input sanitization middleware escaping HTML tags + Security Headers (CSP, X-Frame-Options, X-XSS-Protection, X-Content-Type-Options).
   - **CSRF & Auth Bypass Protection**: HttpOnly, SameSite cookies, CORS origin validation, RS256 JWT token signature verification.
   - **IDOR Protection**: Fine-grained access control ensuring students can only modify/delete their own projects (`created_by = user.sub`).

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18 or higher)
- **PostgreSQL** (v14 or higher) or **Docker & Docker Compose**

---

### Step 1: Database Setup (`init.sql`)

1. Create PostgreSQL database `web_project_hall`:
   ```bash
   createdb -U postgres web_project_hall
   ```
2. Run database initialization script:
   ```bash
   psql -U postgres -d web_project_hall -f backend/init.sql
   ```

---

### Step 2: Environment Configuration

Create `.env` file in the `backend` directory based on `.env.example`:

```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=web_project_hall
DB_USER=postgres
DB_PASSWORD=postgres
JWT_ISSUER=http://localhost:5000
JWT_AUDIENCE=http://localhost:5173
FRONTEND_URL=http://localhost:5173
SESSION_SECRET=super_secret_session_key_12345
```

---

### Step 3: Start Backend & Frontend

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

- App URL: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- OIDC Discovery: `http://localhost:5000/api/auth/.well-known/openid-configuration`
- JWKS Endpoint: `http://localhost:5000/api/auth/jwks.json`

---

## ⚡ Default Demo Credentials (Password: `password123`)

| Role | Email / Username | Password | Access Rights |
| :--- | :--- | :--- | :--- |
| **Student** | `student@school.com` / `student_demo` | `password123` | Create & manage own projects |
| **Recruiter** | `recruiter@school.com` / `recruiter_demo` | `password123` | Browse, view profiles, like projects |
| **Admin** | `admin@school.com` / `admin_user` | `password123` | Full administrative control |

---

## 📄 Submission Files

- **`SE2022045.json`**: Submission metadata file containing Student ID (`SE2022045`), Name (`Chinthana Sandeepa`), App URL, Git repo link, and Blog URL.
- **`docs/OWASP_and_OIDC_Security_Report.md`**: Blog article draft covering OIDC architecture, OWASP Top 10 mitigations, RBAC design, challenges, and learning outcomes.
- **`backend/init.sql`**: Complete database initialization and seed data script.
