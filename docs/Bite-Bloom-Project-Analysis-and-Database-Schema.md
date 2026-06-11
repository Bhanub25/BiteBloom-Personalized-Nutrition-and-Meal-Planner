# Bite-Bloom — Full Project Analysis & Database Schema

**Version:** 1.0 | **Date:** May 25, 2026

> Open `Bite-Bloom-Project-Analysis-and-Database-Schema.html` in Microsoft Word and Save As `.docx` or Print to PDF for best formatting.

---

## 1. Executive Summary

Bite-Bloom is a nutrition and diet management platform with **User**, **Dietician**, and **Admin** roles.

| Component | Port | Database |
|-----------|------|----------|
| user-service | 8081 | Oracle (XEPDB1) |
| admin-dietician-service | 8082 | MongoDB (dietdb) |
| React frontend | 3000 | — (localStorage + API for auth) |

---

## 2. Oracle Schema (user-service)

### ER Diagram

```
USERS (1) ──< (N) CALORIE_LOGS
  ├── (1:1) USER_PROFILES
  ├──< (N) APPOINTMENTS ──> MongoDB.dieticians._id (logical)
  └──< (N) PASSWORD_RESET_TOKENS
```

### Tables

See HTML document for full column tables and DDL script.

**Tables:** `users`, `user_profiles`, `calorie_logs`, `appointments`, `password_reset_tokens`

---

## 3. MongoDB Schema (admin-dietician-service)

**Database:** `dietdb`

| Collection | Primary Key | Logical Foreign Keys |
|------------|-------------|----------------------|
| admins | _id | — |
| dieticians | _id | assignedUserIds → users.id |
| dietPlans | _id | dieticianId → dieticians._id; assignedUserIds → users.id |
| nutritionRecommendations | _id | userId, dieticianId |
| reports | _id | — |
| analytics | _id | userId, dieticianId |

---

## 4. Frontend

- **Path:** `Bite-Bloom/bite-bloom/`
- **Stack:** React 19, Vite, Tailwind
- **API:** `src/services/api.js` (8081 auth, 8082 admin/dietician login)
- **Most dashboards:** localStorage mock data

---

## 5. Full DDL

See `docs/oracle-schema.sql` and HTML file Section 3.4.
