# Bite-Bloom Backend (Spring Boot Microservices)

Two Spring Boot 3.5 services for the Bite-Bloom React frontend:


| Service                     | Port | Database         | Purpose                                            |
| --------------------------- | ---- | ---------------- | -------------------------------------------------- |
| **user-service**            | 8081 | MySQL `dietapp`  | Users, auth, profiles, BMI, calories, appointments |
| **admin-dietician-service** | 8082 | MongoDB `dietdb` | Admins, dieticians, diet plans, reports, analytics |


---

## Prerequisites

- Java 17+
- Maven 3.8+
- MySQL 8+ (running on `localhost:3306`)
- MongoDB 6+ (running on `localhost:27017`)
- Eclipse / Spring Tool Suite (STS) or IntelliJ (optional)

---

## MySQL Setup

1. Start MySQL server.
2. Create database (optional — auto-created via JDBC URL):

```sql
CREATE DATABASE IF NOT EXISTS dietapp;
```

1. Default credentials in `user-service/src/main/resources/application.properties`:

```
username=root
password=root
```

1. Tables are created automatically via Hibernate `ddl-auto=update`:
  - `users`
  - `user_profiles`
  - `calorie_logs`
  - `appointments`

---

## MongoDB Setup

1. Start MongoDB:

```bash
mongod
```

1. Database `dietdb` is created on first write. Collections:
  - `admins`
  - `dieticians`
  - `dietPlans`
  - `reports`
  - `nutritionRecommendations`
  - `analytics`

---

## Run in Eclipse / STS

### Import projects

1. **File → Import → Maven → Existing Maven Projects**
2. Browse to `backend/user-service` → Finish
3. Repeat for `backend/admin-dietician-service`

### Run User Service

1. Right-click `user-service` → **Run As → Spring Boot App**
2. Verify: [http://localhost:8081/swagger-ui.html](http://localhost:8081/swagger-ui.html)

### Run Admin & Dietician Service

1. Right-click `admin-dietician-service` → **Run As → Spring Boot App**
2. Verify: [http://localhost:8082/swagger-ui.html](http://localhost:8082/swagger-ui.html)

### Command line (alternative)

```bash
cd backend/user-service
mvn spring-boot:run

cd backend/admin-dietician-service
mvn spring-boot:run
```

---

## Default Accounts (seeded on startup)


| Role      | Email                                                               | Password |
| --------- | ------------------------------------------------------------------- | -------- |
| User      | [demo@bitebloom.com](mailto:demo@bitebloom.com)                     | user123  |
| User      | (register via API)                                                  | —        |
| Admin     | [admin@bitebloom.com](mailto:admin@bitebloom.com)                   | admin123 |
| Dietician | [sarah@dieticianbitebloom.com](mailto:sarah@dieticianbitebloom.com) | diet123  |


---

## API Endpoint List

### User Service — `http://localhost:8081`


| Method | Endpoint                              | Auth            | Description      |
| ------ | ------------------------------------- | --------------- | ---------------- |
| POST   | `/api/auth/register`                  | Public          | Register user    |
| POST   | `/api/auth/login`                     | Public          | User login       |
| POST   | `/api/auth/forgot-password`           | Public          | Get reset token  |
| POST   | `/api/auth/reset-password`            | Public          | Reset password   |
| GET    | `/api/users/me`                       | USER            | Current user     |
| PUT    | `/api/users/profile`                  | USER            | Update profile   |
| GET    | `/api/users/bmi`                      | USER            | Calculate BMI    |
| GET    | `/api/users/dashboard`                | USER            | Dashboard        |
| GET    | `/api/calories`                       | USER            | Calorie logs     |
| POST   | `/api/calories`                       | USER            | Log calories     |
| GET    | `/api/appointments`                   | USER            | My appointments  |
| POST   | `/api/appointments`                   | USER            | Book appointment |
| GET    | `/api/admin/users`                    | ADMIN           | List users       |
| PATCH  | `/api/admin/users/{id}/status`        | ADMIN           | Block/unblock    |
| DELETE | `/api/admin/users/{id}`               | ADMIN           | Delete user      |
| GET    | `/api/admin/stats`                    | ADMIN           | User counts      |
| GET    | `/api/admin/appointments`             | ADMIN/DIETICIAN | All appointments |
| PATCH  | `/api/admin/appointments/{id}/status` | ADMIN/DIETICIAN | Update status    |


### Admin & Dietician Service — `http://localhost:8082`


| Method   | Endpoint                                  | Auth      | Description                |
| -------- | ----------------------------------------- | --------- | -------------------------- |
| POST     | `/api/admin/auth/login`                   | Public    | Admin login                |
| POST     | `/api/dietician/auth/login`               | Public    | Dietician login            |
| GET      | `/api/admin/dashboard`                    | ADMIN     | Dashboard stats            |
| GET      | `/api/admin/users`                        | ADMIN     | Users (proxied from MySQL) |
| PATCH    | `/api/admin/users/{id}/block`             | ADMIN     | Block user                 |
| DELETE   | `/api/admin/users/{id}`                   | ADMIN     | Delete user                |
| GET      | `/api/admin/reports`                      | ADMIN     | Reports                    |
| POST     | `/api/admin/reports`                      | ADMIN     | Create report              |
| GET      | `/api/admin/dieticians`                   | ADMIN     | List dieticians            |
| GET      | `/api/dietician/dashboard`                | DIETICIAN | Dietician dashboard        |
| GET      | `/api/dietician/appointments`             | DIETICIAN | Appointments               |
| PATCH    | `/api/dietician/appointments/{id}/status` | DIETICIAN | Accept/reject              |
| GET/POST | `/api/dietician/plans`                    | DIETICIAN | Diet plans CRUD            |
| PUT      | `/api/dietician/plans/{id}`               | DIETICIAN | Update plan                |
| POST     | `/api/dietician/plans/{id}/assign`        | DIETICIAN | Assign to users            |
| POST     | `/api/dietician/recommendations`          | DIETICIAN | Nutrition tips             |
| POST     | `/api/dietician/progress`                 | DIETICIAN | Track progress             |


---

## Sample API Requests & Responses

### Register User

**POST** `http://localhost:8081/api/auth/register`

```json
{
  "name": "Alex Kumar",
  "email": "alex@bitebloom.com",
  "password": "user123",
  "goal": "weight-loss"
}
```

**Response (200):**

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "type": "Bearer",
    "userId": 1,
    "name": "Alex Kumar",
    "email": "alex@bitebloom.com",
    "role": "ROLE_USER"
  }
}
```

### User Login

**POST** `http://localhost:8081/api/auth/login`

```json
{
  "email": "demo@bitebloom.com",
  "password": "user123"
}
```

### Update Profile + BMI

**PUT** `http://localhost:8081/api/users/profile`  
**Header:** `Authorization: Bearer <token>`

```json
{
  "age": 28,
  "gender": "male",
  "height": 175,
  "weight": 78,
  "activityLevel": "moderate",
  "medicalConditions": "None",
  "dietaryPreferences": "Vegetarian"
}
```

### Log Calories

**POST** `http://localhost:8081/api/calories`

```json
{
  "intake": 1850,
  "target": 2000,
  "waterMl": 2500
}
```

### Book Appointment

**POST** `http://localhost:8081/api/appointments`

```json
{
  "dieticianName": "Sarah Johnson",
  "dieticianId": "<mongodb-dietician-id>",
  "appointmentDate": "2026-05-25",
  "appointmentTime": "10:00",
  "type": "Initial Consultation",
  "duration": "30 min"
}
```

### Admin Login

**POST** `http://localhost:8082/api/admin/auth/login`

```json
{
  "email": "admin@bitebloom.com",
  "password": "admin123"
}
```

### Create Diet Plan

**POST** `http://localhost:8082/api/dietician/plans`  
**Header:** `Authorization: Bearer <dietician-token>`

```json
{
  "title": "Weight Loss Week 1",
  "description": "High protein, moderate carb plan",
  "goalType": "weight-loss",
  "dailyCalories": 1800,
  "meals": [
    {
      "mealType": "Breakfast",
      "foodName": "Oatmeal with berries",
      "portion": "1 bowl",
      "calories": 350,
      "protein": 12,
      "carbs": 55,
      "fat": 8,
      "time": "08:00",
      "category": "Healthy"
    }
  ]
}
```

---

## Postman Testing

1. Create environment variables:
  - `user_base` = `http://localhost:8081`
  - `admin_base` = `http://localhost:8082`
  - `token` = (set from login response)
2. **User flow:**
  - Register → Login → copy `data.token` to `token`
  - GET `{{user_base}}/api/users/me` with Bearer `{{token}}`
3. **Admin flow:**
  - POST `{{admin_base}}/api/admin/auth/login`
  - GET `{{admin_base}}/api/admin/dashboard` with admin token
  - GET `{{admin_base}}/api/admin/users` (proxies to user-service)
4. **Dietician flow:**
  - POST `{{admin_base}}/api/dietician/auth/login`
  - Create diet plan, update appointment status

Import collection: see `backend/postman/Bite-Bloom-API.postman_collection.json`

---

## Frontend Integration (React)

### 1. Environment variables

Create `Bite-Bloom/bite-bloom/.env`:

```env
VITE_USER_API_URL=http://localhost:8081
VITE_ADMIN_API_URL=http://localhost:8082
```

### 2. API client example

```javascript
const USER_API = import.meta.env.VITE_USER_API_URL;
const ADMIN_API = import.meta.env.VITE_ADMIN_API_URL;

export async function loginUser(email, password) {
  const res = await fetch(`${USER_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  if (json.success) {
    localStorage.setItem('bitebloom_token', json.data.token);
    localStorage.setItem('bitebloom_user', JSON.stringify(json.data));
  }
  return json;
}

export async function apiGet(url, useAdmin = false) {
  const base = useAdmin ? ADMIN_API : USER_API;
  const token = localStorage.getItem('bitebloom_token');
  const res = await fetch(`${base}${url}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}
```

### 3. Role-based login routing


| Frontend role | Login endpoint                        |
| ------------- | ------------------------------------- |
| User          | `POST :8081/api/auth/login`           |
| Admin         | `POST :8082/api/admin/auth/login`     |
| Dietician     | `POST :8082/api/dietician/auth/login` |


### 4. CORS

Both services allow `http://localhost:3000` (configured in `application.properties`).

### 5. Replace localStorage mocks

Map existing keys to APIs:


| localStorage key         | Backend API                          |
| ------------------------ | ------------------------------------ |
| `bitebloom_user`         | `/api/auth/login` + `/api/users/me`  |
| `bitebloom_user_profile` | `PUT /api/users/profile`             |
| `bitebloom_calorie_logs` | `GET/POST /api/calories`             |
| `bitebloom_appointments` | `GET/POST /api/appointments`         |
| Admin users list         | `GET :8082/api/admin/users`          |
| Diet plans               | `GET/POST :8082/api/dietician/plans` |


---

## Project Structure

```
backend/
├── README.md
├── postman/
│   └── Bite-Bloom-API.postman_collection.json
├── user-service/
│   ├── pom.xml
│   └── src/main/java/com/bitebloom/userservice/
│       ├── controller/
│       ├── service/
│       ├── repository/
│       ├── entity/
│       ├── dto/
│       ├── config/
│       ├── security/
│       └── exception/
└── admin-dietician-service/
    ├── pom.xml
    └── src/main/java/com/bitebloom/admindietician/
        ├── controller/
        ├── service/
        ├── repository/
        ├── entity/
        ├── client/
        ├── dto/
        ├── config/
        ├── security/
        └── exception/
```

---

## Security Notes

- JWT secret is shared between services (must match in both `application.properties`).
- Passwords are BCrypt-hashed.
- Roles: `ROLE_USER`, `ROLE_ADMIN`, `ROLE_DIETICIAN`.
- Admin JWT is accepted by user-service for `/api/admin/**` endpoints.

---

## Troubleshooting


| Issue                      | Fix                                             |
| -------------------------- | ----------------------------------------------- |
| MySQL connection refused   | Start MySQL, verify port 3306 and credentials   |
| MongoDB connection refused | Run `mongod` on port 27017                      |
| 403 on admin user APIs     | Use admin token from `:8082` login              |
| CORS error from React      | Ensure frontend runs on `localhost:3000`        |
| JWT invalid                | Ensure both services use identical `jwt.secret` |


