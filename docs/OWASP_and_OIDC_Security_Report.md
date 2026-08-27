# Securing Web Applications: OIDC Authentication and OWASP Top 10 Vulnerability Mitigation

> **Author**: Chinthana Sandeepa (SE2022045)  
> **Course**: Information Security — Assessment 2: Secure Web Application Development  
> **Repository**: [GitHub Repository](https://github.com/Chinthana1234/web-project-hall.git)  
> **Application URL**: `http://localhost:5173`

---

## 1. Executive Summary & Application Overview

In modern web application engineering, identity management and access control form the bedrock of cybersecurity. As part of **Assessment 2: Secure Web Application Development**, this project enhances the **Project Hall (Student Project Showcase Platform)** by integrating **OpenID Connect (OIDC)** federated authentication, robust **Role-Based Access Control (RBAC)**, and comprehensive mitigations for **OWASP Top 10** web security vulnerabilities.

The platform caters to three primary user roles:
1. **Student**: Can publish projects, upload thumbnails, edit/manage **only** their own projects, and maintain their student profile.
2. **Recruiter**: Can browse public student project showcases, view student profiles, and like projects.
3. **Admin**: Owns system administrative capabilities, managing user permissions, project visibility, and platform security.

---

## 2. Authentication Protocols & Implementation Strategy (OIDC / SAML)

### 2.1 OIDC Architecture & Token Signature (RS256)

Authentication was implemented using **OpenID Connect (OIDC)** standards, backed by asymmetric cryptography:
- **Asymmetric Signing (RS256)**: Access tokens and ID tokens are digitally signed using an RSA Private Key (2048-bit) and verified across microservices using an RSA Public Key.
- **JWKS Endpoint (`/api/auth/jwks.json`)**: Exposes JSON Web Key Sets (JWKS) allowing frontend components and third-party services to dynamically fetch public keys for token validation without sharing private secrets.
- **OpenID Discovery (`/.well-known/openid-configuration`)**: Provides standardized metadata endpoints detailing token endpoints, userinfo endpoints, and supported algorithms.
- **Token Claims**:
  - `sub`: Unique User ID.
  - `username`: IdP-authenticated username.
  - `email`: Authenticated email address.
  - `role`: Role claim (`student`, `recruiter`, or `admin`).
  - `contact_number` & `organization_name`: Profile identity claims.

### 2.2 Dual Auth Strategy: Cloud IdP & Local OIDC Provider

- **Cloud Identity Provider (Google OAuth2 / OIDC)**: Integrates seamlessly via Passport.js Google Strategy for enterprise single sign-on (SSO).
- **Local Passwordless Magic OTP & Password OIDC Server**: Supports fallback passwordless OTP links (5-minute expiration) and PBKDF2 password hashing (SHA-512 with random 16-byte salt).

---

## 3. Fine-Grained Access Control & RBAC

Access control is strictly enforced on both API routes and data retrieval queries based on the verified JWT access token:

### 3.1 Token Validation Middleware (`authenticateToken`)
Every protected request extracts the `access_token` from HTTP-Only cookies or the `Authorization: Bearer <token>` header. The token's signature, expiration, issuer (`JWT_ISSUER`), and audience (`JWT_AUDIENCE`) are validated before attaching `req.user`.

### 3.2 IDOR & Ownership Validation (`requireProjectOwnership`)
To prevent **Insecure Direct Object References (IDOR)**:
- Students creating or updating projects pass through `requireProjectOwnership` middleware, verifying that `project.created_by === req.user.sub` unless the user possesses the `admin` role.

---

## 4. OWASP Top 10 Security Mitigations

### 4.1 A01: Broken Access Control
- **Mitigation**: Implemented explicit backend role checks (`requireRole`) and IDOR ownership verification on every state-changing endpoint. Prevented horizontal privilege escalation.

### 4.2 A03: Injection (SQL Injection)
- **Mitigation**: Replaced raw string concatenation with **Knex.js parameterized query builders** and prepared statements across all database transactions. User inputs are bound as parameter arguments rather than inline SQL literals.

### 4.3 A07: Identification & Authentication Failures
- **Mitigation**:
  - Password hashes use **PBKDF2** with 1,000 iterations and unique cryptographic salts.
  - Refresh tokens are stored in the database with strict revocation flags (`revoked_at`).
  - Session cookies enforce `HttpOnly`, `SameSite=Lax`, and 15-minute access token lifetimes.

### 4.4 A05: Security Misconfiguration & XSS
- **Mitigation**:
  - Implemented global HTTP Security Headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, `Content-Security-Policy (CSP)`.
  - Added input sanitization middleware (`sanitizeInput`) escaping HTML entities (`<`, `>`, `"`, `'`, `/`) prior to processing request payloads.

---

## 5. Learning Outcomes & Key Takeaways

Through this assessment, I gained practical hands-on experience in:
- Designing and deploying **OIDC-compliant authentication architectures**.
- Building **defense-in-depth security mechanisms** against OWASP Top 10 vulnerabilities.
- Enforcing **cryptographic integrity** using RS256 JWT tokens and HTTP-Only security cookies.
- Developing clean, responsive, and secure role-tailored user interfaces with React and Express.

---

*Published as part of Assessment 2: Secure Web Application Development by Chinthana Sandeepa (SE2022045).*
