# PCPFA Issue Tracker

This workspace contains a backend Node.js application and a frontend React application for the exam project.

## Backend

Location: `backend`

Install and run:

```bash
cd backend
npm install
cp .env.example .env
# Edit .env if needed
npm run dev
```

API endpoints are exposed under `/api`.

## Frontend

Location: `frontend`

Install and run:

```bash
cd frontend
npm install
npm run dev
```

The frontend proxies `/api` requests to `http://localhost:5000`.

## Deployment

- Backend GitHub repo: `https://github.com/ritviklogesh08/finalpcp`
- Frontend GitHub repo: `https://github.com/ritviklogesh08/finalpcp-frontend`
- Backend Render config: `render.yaml`
- Frontend Vercel config: `frontend/vercel.json`

### Recommended deployment steps

1. Log in to Vercel and deploy the `frontend` folder as a static Vite app.
2. Set `VITE_API_URL` as an environment variable in Vercel after deployment.
3. Add a Render service using `render.yaml` or via the Render dashboard.
4. Configure Render environment variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
5. Update `frontend/.env.example` with your backend live URL.

## MongoDB Atlas

Example Atlas connection string:

```text
mongodb+srv://<username>:<password>@cluster0.qcak6qb.mongodb.net/e0423001_db?retryWrites=true&w=majority
```

Replace `<username>` and `<password>` with your Atlas user credentials.

### Test DB connection locally

1. Install backend dependencies if needed:

```bash
cd backend
npm install
```

2. Edit `backend/.env` and set `MONGODB_URI` (or copy from `backend/.env.example`).

3. Run the test script to verify connectivity:

```bash
node scripts/test-db.js
```

The script will print `Connected to MongoDB` on success or an error message otherwise.

## Features implemented

- JWT authentication and protected routes
- User, project, issue, comment APIs
- Issue assignment and workflow status updates
- Data synchronization endpoint reading sample dataset
- Analytics endpoints for issues and projects
- React login page, dashboard, global state with Context + reducer
- `window.appState` global state exposure
