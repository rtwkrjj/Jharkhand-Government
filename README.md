# Integrated Jharkhand Government Online Directory (IGOD) — Production Backend & Portal

A production-ready, secure, scalable full-stack web application and RESTful API for the **Integrated Jharkhand Government Online Directory**. This platform serves as a single-point verified directory to discover, filter, search, and manage official Government of Jharkhand websites, departments, commissions, statutory bodies, directorates, boards, public sector undertakings, universities, district administration portals, and citizen welfare schemes.

---

## 🏛️ System Architecture

```
[ Frontend Client: index.html (Vanilla JS + Responsive UI) ]
                     │  (Fetch API / CORS / Bearer JWT)
                     ▼
[ Express API Server (Node.js) ]
  ├── Security Layer: Helmet (CSP), CORS, Rate Limiting, Mongo Sanitize, HPP, Compression
  ├── Logging: Morgan + Winston (Console Stream & Log Files in /logs)
  ├── Routing Layer: /api/v1/ (auth, directory, submissions, lookups, stats)
  ├── Controller & Validation Layer: Express-Validator, Sanitizers, Error Handler
  └── Data Layer (Mongoose ODM)
                     │
                     ▼
          [ MongoDB Database ]
   (Users, DirectoryItems, Categories, Districts, Submissions)
```

---

## 🚀 Key Features

1. **RESTful CRUD Operations**:
   - Create, Read, Update, Delete directory entries with full validation and domain auto-extraction.
   - Comprehensive filtering by Category, District, Verification status, and Pagination.
   - High-performance full-text search with regex and index support.

2. **User Authentication & Role-Based Access Control (RBAC)**:
   - Secure JWT token-based authentication with bcrypt password hashing.
   - Three user tiers: `citizen`, `officer`, and `admin`.
   - Protected and authorized endpoints for directory moderation.

3. **Citizen Contribution & "Suggest a Site" Workflow**:
   - Public submission endpoint for citizens and officers to suggest official websites.
   - Administrative review queue to approve or reject submissions with optional one-click publishing.

4. **Production Security & Hardening**:
   - **Helmet**: Secures HTTP response headers and Content Security Policy (CSP).
   - **CORS**: Configurable cross-origin resource sharing.
   - **Rate Limiting**: Distinct rate limits for public API (300 req/15 min) and authentication endpoints (30 req/15 min).
   - **NoSQL Injection & Parameter Pollution Prevention**: `express-mongo-sanitize` and `hpp`.
   - **Gzip Compression**: `compression` for high-throughput responses.

5. **Industrial Logging & Monitoring**:
   - **Winston + Morgan**: Multi-transport logging (colored console in dev, rotating file logs in production: `logs/error.log` and `logs/combined.log`).
   - `/api/health` health check endpoint for container orchestrators (Kubernetes, AWS ECS, Docker).

6. **Automated Testing Suite**:
   - Unit & integration tests with **Jest** and **Supertest** using an in-memory MongoDB server (`mongodb-memory-server`) — tests run isolated without external DB dependencies.

7. **Containerization**:
   - Multi-stage optimized **Dockerfile** (non-root `node` user, health checks).
   - **Docker Compose** orchestration with persistent MongoDB volumes.

8. **Dynamic Frontend Integration**:
   - Connected `index.html` with live backend APIs: dynamic live search, category sidebar filtering, district switching, interactive login/registration modal, administrative CRUD controls, site suggestion modal, and toast alerts.

---

## 📂 Project Directory Structure

```
├── config/
│   ├── db.js                 # MongoDB connection & reconnect logic
│   └── logger.js             # Winston logger configuration
├── controllers/
│   ├── authController.js      # Register, login, profile, password update
│   ├── directoryController.js # Directory CRUD, live search, stats summary
│   ├── lookupController.js    # Category & District lookup queries
│   └── submissionController.js# Citizen site suggestions & admin review
├── middleware/
│   ├── auth.js               # JWT verification & role authorization
│   ├── errorHandler.js       # Centralized error handler & APIError
│   ├── security.js           # Helmet, CORS, Rate Limiters, Sanitizers
│   └── validator.js          # Express-validator input schemas
├── models/
│   ├── Category.js           # Directory categories schema
│   ├── DirectoryItem.js      # Government office / website schema & text indexes
│   ├── District.js           # 24 Jharkhand districts schema
│   ├── Submission.js         # Site suggestions schema
│   └── User.js               # User accounts, bcrypt hashing & JWT methods
├── public/
│   └── js/
│       └── app.js            # Client-side integration module
├── routes/
│   ├── authRoutes.js         # /api/v1/auth
│   ├── directoryRoutes.js    # /api/v1/directory
│   ├── lookupRoutes.js       # /api/v1/lookups
│   └── submissionRoutes.js   # /api/v1/submissions
├── seed/
│   └── seeder.js             # Database seeder with authentic state data
├── tests/
│   ├── auth.test.js          # Authentication test suite
│   └── directory.test.js     # Directory CRUD & search test suite
├── .dockerignore
├── .env.example
├── .gitignore
├── app.js                    # Express app initialization & middleware
├── Dockerfile                # Production multi-stage Dockerfile
├── docker-compose.yml        # Docker Compose configuration
├── index.html                # Frontend directory user interface
├── package.json              # Dependencies and NPM scripts
├── README.md                 # Complete documentation
└── server.js                 # HTTP server entrypoint & graceful shutdown
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory:

```env
# Server
PORT=5000
NODE_ENV=development

# Database (MongoDB Local / Docker / Atlas)
MONGO_URI=mongodb://127.0.0.1:27017/jharkhand_gov_directory

# JWT Authentication
JWT_SECRET=jharkhand_gov_secure_jwt_secret_key_2026_nic_india_directory_portal
JWT_EXPIRES_IN=7d

# CORS & Security
CORS_ORIGIN=*
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300

# Logging
LOG_LEVEL=info
```

---

## 🛠️ Quick Start & Local Setup

### 1. Prerequisites
- **Node.js** (v18.x or v20.x LTS)
- **MongoDB** (Local instance, Docker, or MongoDB Atlas connection string)
- **npm** or **yarn**

### 2. Install Dependencies
```bash
npm install
```

### 3. Seed Database
Populates all 10 categories, 24 Jharkhand districts, default administrator/officer credentials, and authentic department entries:
```bash
npm run seed
```

> **Default Seed Credentials:**
> - **Admin Account**: `admin@jharkhand.gov.in` / `Admin@Jharkhand2026` (Role: `admin`)
> - **Officer Account**: `officer@jharkhand.gov.in` / `Officer@Jharkhand2026` (Role: `officer`)

To wipe the database:
```bash
npm run seed:destroy
```

### 4. Run Server
- **Development mode** (with auto-reload):
  ```bash
  npm run dev
  ```
- **Production mode**:
  ```bash
  npm start
  ```

Access the portal in your browser at: `http://localhost:5000`  
API Root: `http://localhost:5000/api/v1`

---

## 🧪 Running Automated Tests

Run the complete Jest & Supertest test suite:
```bash
npm test
```

Watch mode for development:
```bash
npm run test:watch
```

---

## 🐳 Docker Deployment

### Run with Docker Compose
To build and start both the Express API and MongoDB database containers:
```bash
docker-compose up --build
```

Stop containers:
```bash
docker-compose down
```

---

## 📖 Complete REST API Documentation

### Base URL: `/api/v1`

### 1. Authentication Endpoints (`/api/v1/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new citizen account |
| `POST` | `/api/v1/auth/login` | Public | Log in with email & password, returns JWT token |
| `GET` | `/api/v1/auth/me` | Private | Get current authenticated user profile |
| `PUT` | `/api/v1/auth/update-password` | Private | Update current user's password |

#### Example Login Request:
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@jharkhand.gov.in",
  "password": "Admin@Jharkhand2026"
}
```

#### Example Login Response:
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "66ce9384b76...",
    "name": "State Portal Administrator",
    "email": "admin@jharkhand.gov.in",
    "role": "admin",
    "department": "Department of Information Technology & e-Governance"
  }
}
```

---

### 2. Directory Endpoints (`/api/v1/directory`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/directory` | Public | Get all directory items (Supports `category`, `district`, `search`, `page`, `limit`, `sort`) |
| `GET` | `/api/v1/directory/search?q=query` | Public | Instant full-text search across titles, URLs, tags, and descriptions |
| `GET` | `/api/v1/directory/stats/summary` | Public | Get portal statistics (verified websites count, categories, districts) |
| `GET` | `/api/v1/directory/:id` | Public | Get single directory entry by MongoDB ID |
| `POST` | `/api/v1/directory` | Private (`admin`, `officer`) | Create a new official directory entry |
| `PUT` | `/api/v1/directory/:id` | Private (`admin`, `officer`) | Update an existing directory entry |
| `DELETE` | `/api/v1/directory/:id` | Private (`admin` only) | Delete an entry permanently |

#### Example Create Directory Item:
```http
POST /api/v1/directory
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "title": "Jharkhand Industrial Area Development Authority (JIADA)",
  "url": "https://jiada.jharkhand.gov.in",
  "category": "Boards / Undertakings",
  "district": "Ranchi",
  "description": "Industrial land allotment, single window clearance, and industrial corridor development in Jharkhand.",
  "tags": ["industry", "land", "jiada", "investment"],
  "isVerified": true
}
```

---

### 3. Website Suggestion Endpoints (`/api/v1/submissions`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/submissions` | Public | Citizen site contribution & suggestion |
| `GET` | `/api/v1/submissions` | Private (`admin`, `officer`) | List all website suggestions (filter by `status=pending`) |
| `PUT` | `/api/v1/submissions/:id/review` | Private (`admin`, `officer`) | Approve/reject suggestion (`publishDirectly: true`) |

---

### 4. Lookups & Meta Endpoints (`/api/v1/lookups`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/lookups/categories` | Public | Get 10 directory categories with active entry counts |
| `GET` | `/api/v1/lookups/districts` | Public | Get all 24 Jharkhand districts with portal URLs & divisions |

---

## ☁️ Production Deployment Instructions

### 1. Deploy to Render / Railway
1. Push your repository to GitHub.
2. In **Render** or **Railway**, create a **New Web Service** and connect your repository.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Set Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<Your MongoDB Atlas Connection String>`
   - `JWT_SECRET=<Random 64-char string>`
   - `PORT=5000`
6. (Optional) Run `npm run seed` once from the service console or build step to populate official data.

### 2. Deploy to Heroku
```bash
heroku create jharkhand-gov-directory
heroku config:set NODE_ENV=production
heroku config:set MONGO_URI="mongodb+srv://user:pass@cluster.mongodb.net/jharkhand_gov_directory?retryWrites=true&w=majority"
heroku config:set JWT_SECRET="your_production_jwt_secret_key"
git push heroku main
heroku run npm run seed
heroku open
```

### 3. Deploy to AWS (EC2 / ECS / Lightsail) with Docker
1. Clone repository on your EC2 instance:
   ```bash
   git clone <repo-url> && cd "Jharkhand Government"
   ```
2. Configure `.env` with production secrets and MongoDB URI.
3. Start container with Docker Compose:
   ```bash
   docker-compose -f docker-compose.yml up -d --build
   ```
4. Set up Nginx reverse proxy with SSL certificate (Certbot / Let's Encrypt) pointing port 80/443 to `http://localhost:5000`.

---

## 🛡️ Security Best Practices Implemented

- Password hashing using `bcryptjs` with salt rounds = 10.
- Protection against NoSQL Injection attacks using `express-mongo-sanitize`.
- Parameter pollution defense via `hpp`.
- Rate limiting to block brute-force password guessing and DDoS attacks.
- Robust HTTP security headers with `helmet`.
- Input validation and sanitization using `express-validator`.
- Strict CORS rules.
- Graceful shutdown handlers (`SIGTERM`, `SIGINT`) ensuring database connection pools are closed properly.

---

## 📄 License & Attribution
Maintained for the **Government of Jharkhand** in accordance with digital governance standards established by the **National Informatics Centre (NIC)**, Ministry of Electronics & Information Technology, Government of India.
