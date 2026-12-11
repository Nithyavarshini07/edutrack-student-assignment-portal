# EduTrack backend

The backend uses Express, MongoDB Atlas through Mongoose, JWT authentication, bcrypt password hashing, and Multer uploads. The React app uses these APIs for authentication and application data; only the bearer-token session is kept in browser storage.

## 1. Configure MongoDB Atlas

1. In Atlas, create a database user and allow your development IP address in Network Access.
2. Create or choose the `edutrack` database and copy the Node.js connection URI from Atlas.
3. From the `backend` folder, run `Copy-Item .env.example .env` in PowerShell if `.env` does not already exist.
4. Put the Atlas URI in `MONGODB_URI` in `.env`. Keep the URI, database password, and JWT secret private. If the password contains reserved URI characters, URL-encode it.
5. Set `JWT_SECRET` to your own private value of at least 32 characters. The application loads `backend/.env` explicitly before importing the Express app; `.env.example` is never loaded automatically.

Do not commit `.env` or paste database credentials into source code.

## 2. Install and start

In one terminal, from the project root:

```powershell
cd backend
npm install
npm run dev
```

The backend connects to MongoDB before it starts listening at `http://localhost:5000`. If Atlas cannot be reached or the URI is missing, startup fails with an error rather than reporting a successful connection.

Check `http://localhost:5000/api` for API reachability, `/api/health` for server status, and `/api/health/database` for database status.

## 3. Run the existing frontend

Open a second terminal at the project root:

```powershell
npm install
npm run dev
```

Vite runs at `http://localhost:5173`. The frontend API base defaults to `http://localhost:5000/api` in development and to `https://edutrack-student-assignment-portal.onrender.com/api` in production. Set `VITE_API_URL` to override it; the root `.env.example` contains the development default.

## API outline

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/me`
- `GET /api/assignments`, `GET /api/assignments/:id`, `POST /api/assignments`, `PATCH /api/assignments/:id`, `DELETE /api/assignments/:id`
- `GET /api/submissions`, `POST /api/submissions`, `GET /api/submissions/:id/file`
- `GET /api/evaluations`, `POST /api/evaluations/:submissionId`
- `GET /api/announcements`, `POST /api/announcements`, `GET /api/users/students`

Protected routes use `Authorization: Bearer <token>`. Students and faculty are restricted by role and ownership. Assignment and submission uploads accept PDF, DOC, or DOCX up to 5 MB and are stored under the ignored `uploads/` folder.

## Collection relationships

- Assignment documents reference their faculty author.
- Submission documents reference the assignment and student.
- Evaluation documents reference one submission and the faculty evaluator.

MongoDB stores these references as ObjectIds; Mongoose `populate()` is used when related details are needed.
