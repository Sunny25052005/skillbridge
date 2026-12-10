# SkillBridge – Student Collaboration Network

**Tagline:** Connect. Collaborate. Create.

SkillBridge is a full-stack MERN web application where college students and developers can discover teammates based on technical skills, form development teams, publish projects, and collaborate.

## Tech Stack

- **Frontend:** React.js, Vite, React Router DOM, Axios, Lucide React, CSS3
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, bcryptjs, dotenv, cors, cookie-parser, Nodemon

## Project Structure

```text
SkillBridge/
├── client/          # React + Vite frontend
├── server/          # Node + Express + MongoDB backend
├── .gitignore
└── README.md
```

## Getting Started (Week 1, Day 1)

### 1. Configure Backend Environment Variables

Create `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 2. Run the Backend

```bash
cd server
npm install
npm run dev
```

### 3. Run the Frontend

```bash
cd client
npm install
npm run dev
```
