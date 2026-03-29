# ⚡ TaskFlow API

> Scalable REST API with JWT Authentication, Role-Based Access Control, and a React frontend — built for the Backend Developer Intern assignment.

---

## 📋 Table of Contents
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Quick Start (Local)](#-quick-start-local)
- [Quick Start (Docker)](#-quick-start-docker)
- [API Endpoints](#-api-endpoints)
- [Database Schema](#-database-schema)
- [Security Practices](#-security-practices)
- [Scalability Notes](#-scalability-notes)

---

## ✅ Features

| Category | Details |
|---|---|
| **Auth** | Register, Login, JWT access tokens, Refresh tokens, Logout |
| **Roles** | `user` (own tasks only) · `admin` (all tasks + user management) |
| **Tasks CRUD** | Create, Read (paginated + filtered), Update, Delete, Stats |
| **Admin** | List users, update role/status, delete users |
| **Validation** | express-validator on all inputs; sanitized & typed |
| **Docs** | Swagger UI at `/api/docs` · Postman collection included |
| **Security** | Helmet, CORS, rate limiting, bcrypt (12 rounds), UUID PKs |
| **Logging** | Winston (console + file) · Morgan HTTP access logs |
| **Docker** | Docker Compose for backend + frontend + Postgres + Redis |

---

## 🛠 Tech Stack

**Backend**
- Node.js 20 + Express 4
- PostgreSQL 16 (via `pg` pool)
- JWT (`jsonwebtoken`) · Password hashing (`bcryptjs`)
- Swagger (`swagger-jsdoc` + `swagger-ui-express`)
- Winston logging · Morgan HTTP logger
- Helmet · CORS · express-rate-limit

**Frontend**
- React 18 + React Router v6
- Axios (with JWT interceptor + auto-refresh)
- react-hot-toast for notifications
- Pure CSS (no UI library — custom dark design system)

**Infrastructure**
- Docker + Docker Compose
- Nginx (frontend production build)
- Redis (ready for caching integration)

---

## 📁 Project Structure

```
taskflow-api/
├── backend/
│   ├── src/
│   │   ├── config/         # DB pool, migrations, seed, swagger
│   │   ├── controllers/    # auth, task, admin business logic
│   │   ├── middleware/      # auth (JWT), errorHandler, validate
│   │   ├── models/         # UserModel, TaskModel (raw SQL)
│   │   ├── routes/         # auth, task, admin routes + JSDoc
│   │   ├── utils/          # logger, jwt helpers, response helpers
│   │   └── validators/     # express-validator chains
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Layout, ProtectedRoute, TaskModal
│   │   ├── context/        # AuthContext (global auth state)
│   │   ├── pages/          # Login, Register, Dashboard, Tasks, Admin
│   │   └── utils/          # axios instance with interceptors
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── TaskFlow_API.postman_collection.json
```

---

## 🚀 Quick Start (Local)

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ running locally

### 1. Clone & Configure

```bash
git clone https://github.com/YOUR_USERNAME/taskflow-api.git
cd taskflow-api
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env → set DB_PASSWORD and a strong JWT_SECRET
npm install
```

### 3. Database Setup

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE taskflow_db;"

# Run migrations (creates all tables + indexes + triggers)
npm run db:migrate

# Seed default users
npm run db:seed
```

Seed creates two accounts:
| Role  | Email                  | Password   |
|-------|------------------------|------------|
| Admin | admin@taskflow.com     | Admin@123  |
| User  | john@example.com       | User@123   |

### 4. Start Backend

```bash
npm run dev          # development (nodemon)
# or
npm start            # production
```

Backend runs at **http://localhost:5000**
Swagger docs at **http://localhost:5000/api/docs**

### 5. Frontend Setup

```bash
cd ../frontend
npm install
npm start
```

Frontend runs at **http://localhost:3000**

---

## 🐳 Quick Start (Docker)

```bash
# From repo root — builds & starts everything
docker compose up --build

# Run migrations inside the container
docker exec taskflow_backend node src/config/migrate.js
docker exec taskflow_backend node src/config/seed.js
```

| Service  | URL                        |
|----------|----------------------------|
| Frontend | http://localhost:3000       |
| Backend  | http://localhost:5000       |
| Swagger  | http://localhost:5000/api/docs |
| Postgres | localhost:5432              |

---

## 📡 API Endpoints

All endpoints are versioned under `/api/v1`.

### Auth
| Method | Endpoint               | Auth | Description            |
|--------|------------------------|------|------------------------|
| POST   | `/auth/register`       | —    | Register a new user    |
| POST   | `/auth/login`          | —    | Login, get tokens      |
| GET    | `/auth/me`             | ✅   | Get current user       |
| POST   | `/auth/refresh`        | —    | Refresh access token   |
| POST   | `/auth/logout`         | ✅   | Invalidate refresh token |

### Tasks
| Method | Endpoint               | Auth | Role  | Description               |
|--------|------------------------|------|-------|---------------------------|
| GET    | `/tasks`               | ✅   | Any   | List tasks (paginated)    |
| GET    | `/tasks/stats`         | ✅   | Any   | Task counts by status     |
| GET    | `/tasks/:id`           | ✅   | Any   | Get single task           |
| POST   | `/tasks`               | ✅   | Any   | Create task               |
| PUT    | `/tasks/:id`           | ✅   | Any   | Update task               |
| DELETE | `/tasks/:id`           | ✅   | Any   | Delete task               |

> **Note:** Users only see/modify their own tasks. Admins can see all tasks.

### Admin
| Method | Endpoint               | Auth | Role  | Description         |
|--------|------------------------|------|-------|---------------------|
| GET    | `/admin/users`         | ✅   | Admin | List all users      |
| GET    | `/admin/users/:id`     | ✅   | Admin | Get user by ID      |
| PATCH  | `/admin/users/:id`     | ✅   | Admin | Update role/status  |
| DELETE | `/admin/users/:id`     | ✅   | Admin | Delete user         |

### Query Parameters (Tasks)
```
GET /api/v1/tasks?status=todo&priority=high&page=1&limit=20&sort=due_date&order=asc
```

### Standard Response Format
```json
{
  "success": true,
  "message": "Tasks retrieved",
  "data": [...],
  "pagination": { "page": 1, "limit": 20, "total": 45, "totalPages": 3 },
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

---

## 🗄 Database Schema

```sql
-- Users
users (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         VARCHAR(100)  NOT NULL,
  email        VARCHAR(255)  UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role         VARCHAR(20)   DEFAULT 'user'  -- 'user' | 'admin'
  is_active    BOOLEAN       DEFAULT true,
  created_at   TIMESTAMPTZ   DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   DEFAULT NOW()   -- auto-updated via trigger
)

-- Tasks
tasks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title       VARCHAR(255)  NOT NULL,
  description TEXT,
  status      VARCHAR(20)   DEFAULT 'todo'    -- 'todo'|'in_progress'|'done'
  priority    VARCHAR(10)   DEFAULT 'medium'  -- 'low'|'medium'|'high'
  due_date    TIMESTAMPTZ,
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ   DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   DEFAULT NOW()
)

-- Refresh Tokens (for token invalidation / logout)
refresh_tokens (
  id         UUID PRIMARY KEY,
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  token      VARCHAR(500) UNIQUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
)
```

**Indexes:** `users(email)`, `tasks(user_id)`, `tasks(status)`, `refresh_tokens(token)`, `refresh_tokens(user_id)`

---

## 🔐 Security Practices

1. **Password Hashing** — bcrypt with 12 salt rounds (adaptive, brute-force resistant)
2. **JWT** — Short-lived access tokens (7d) + long-lived refresh tokens (30d) stored in DB for revocation
3. **Role-Based Access** — Middleware chain: `authenticate` → `authorize('admin')`
4. **Input Validation** — express-validator on every endpoint; inputs trimmed & typed
5. **SQL Injection Prevention** — Parameterized queries via `pg` pool (never string interpolation)
6. **Rate Limiting** — 100 req/15min globally; 20 req/15min on auth endpoints
7. **Security Headers** — Helmet sets X-Frame-Options, CSP, HSTS, etc.
8. **CORS** — Allowlist-based origin validation
9. **Body Size Limit** — JSON body capped at 10kb
10. **Non-root Docker** — Backend container runs as unprivileged `appuser`

---

## 📈 Scalability Notes

### Current Architecture
The app uses a **modular monolith** pattern — controllers, models, routes, and middleware are cleanly separated by domain, making it trivial to split into microservices later.

### Horizontal Scaling Path

```
                    ┌─────────────────────┐
                    │    Load Balancer     │  (Nginx / AWS ALB)
                    │  (round-robin / IP)  │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              ▼                ▼                 ▼
        [API Server 1]   [API Server 2]   [API Server 3]
              │                │                 │
              └────────────────┼─────────────────┘
                               │
              ┌────────────────┼────────────────┐
              ▼                                  ▼
     [PostgreSQL Primary]              [Redis Cache]
     [PostgreSQL Replica]
```

### Key Scaling Strategies

| Strategy | Implementation |
|---|---|
| **Stateless JWT** | No server-side sessions; any instance can verify tokens |
| **DB Connection Pool** | `pg.Pool` with configurable `max` connections |
| **Redis Caching** | Add caching layer for `/tasks/stats`, user profiles (container included) |
| **Read Replicas** | Route GET queries to replica; writes to primary |
| **Microservices** | Split `auth-service`, `task-service`, `admin-service` along route boundaries |
| **Message Queue** | Add RabbitMQ/SQS for async operations (email notifications, etc.) |
| **API Gateway** | Kong/AWS API Gateway for rate limiting, auth, routing at scale |

### Estimated Capacity (single server, 2 vCPU / 4GB RAM)
- **~500 concurrent users** with current pool settings
- Scale to **10,000+** with horizontal pods + Redis + read replicas

---

## 📦 Postman Collection

Import `TaskFlow_API.postman_collection.json` into Postman.

The collection uses **collection variables** — the Login request automatically saves the `access_token` and `refresh_token` for all subsequent requests.

---

## 📄 License

MIT — free to use for assignment submission and personal projects.
