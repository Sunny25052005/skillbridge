# SkillBridge – Student Collaboration Network

**Tagline:** Connect. Collaborate. Create.

SkillBridge is a full-stack MERN web application where college students and developers can manage technical profiles, discover compatible teammates based on skills and interests, form development teams, publish projects, and collaborate.

## Tech Stack

- **Frontend:** React.js, Vite, React Router DOM, Axios, Lucide React, CSS3
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `dotenv`, `cors`, `cookie-parser`, Nodemon

## Project Structure

```text
SkillBridge/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/ComingSoon.jsx
│   │   │   ├── dashboard/           # GetStartedCard, StatCard, SystemStatusCard
│   │   │   ├── layout/              # MainLayout, Sidebar, TopNav
│   │   │   └── teams/               # TeamMembers, MemberCard & TeamMembers.css
│   │   ├── context/                 # Light/dark ThemeContext & hooks
│   │   ├── pages/
│   │   │   ├── dashboard/DashboardPage.jsx
│   │   │   ├── profile/             # ProfilePage, TagEditor, Profile.css
│   │   │   ├── discover/            # DiscoverPage, DeveloperCard, Discover.css
│   │   │   ├── projects/            # ProjectsPage, CreateProjectPage, ProjectDetailsPage, projectUtils.js & CSS
│   │   │   └── teams/               # TeamsPage, CreateTeamPage, TeamDetailsPage, CollaborationsPage, CollaborationRequestsPage, JoinRequestsPage, MyRequestsPage & CSS
│   │   ├── services/api.js          # Axios instance (/api proxy) + JWT interceptor
│   │   └── App.jsx
│   └── vite.config.js               # Proxies /api requests to http://localhost:5000
├── server/
│   ├── config/db.js                 # MongoDB Atlas connection
│   ├── controllers/                 # auth, profile, developer, project, team, joinRequest, collaboration controllers
│   ├── middleware/authMiddleware.js # JWT Bearer verification (protect)
│   ├── models/                      # User, Project, Team, JoinRequest, CollaborationRequest
│   ├── routes/                      # health, auth, profile, developer, project, team, joinRequest, collaboration routes
│   ├── utils/                       # compatibilityScore, stringArray, transaction
│   └── server.js
├── .gitignore
└── README.md
```

## Implemented Features (Weeks 1–3)

### Week 1: Foundation & Authentication
- Express server, MongoDB Atlas connection, health-check API (`GET /api/health`), and Vite proxy integration
- Responsive SkillBridge dashboard with light/dark theme toggle
- Student registration (`bcryptjs` password hashing) and JWT login (`POST /api/auth/register`, `POST /api/auth/login`)
- JWT authentication middleware (`protect`) and current-user check (`GET /api/auth/me`)
- Protected Student Profile API (`GET /api/profile/me`, `PUT /api/profile/me`)

### Week 2: Profiles, Skills & Developer Discovery
- **Student Profile Editing (`/profile`):** View and edit academic details, bio, experience level, availability, GitHub/LinkedIn links (read-only email, strict field allowlist & validation)
- **Skills & Interests Management:** Tag/chip editor with duplicate prevention, whitespace trimming, and item limits
- **Developer Search API (`GET /api/developers`):** Case-insensitive escaped-regex search across name, college, department, skills, and interests (excluding the caller and admin accounts)
- **Filtering, Sorting & Pagination:** Filters for `skills`, `interests`, `college`, `department`, and `graduationYear`; sorting by `compatibility`, `newest`, `oldest`, `name_asc`, `name_desc`; pagination with `page` and `limit` (max 50)
- **Compatibility Scoring:** Jaccard similarity across normalized skills (70%) and interests (30%), returning `compatibilityScore`, `matchingSkills`, and `matchingInterests`
- **Discover Page (`/discover`):** Debounced search, filters, quick skill pills, compatibility badges with highlighted matches, sorting, pagination, and responsive light/dark states

### Week 3 (Days 1–6): Projects, Details, Teams, Join Requests, Member Management & Collaborations
- **Project Model (`Project.js`):** Title, description, category, `techStack`, `requiredSkills`, `owner` (`ObjectId` ref to `User`), `status` (`Planning`, `In Progress`, `Completed`), and timestamps
- **Project CRUD APIs (`/api/projects*`):** Create (`POST /`), list all (`GET /`), list mine (`GET /my`), details (`GET /:id` with safe public owner profile fields), and owner-only (`403` enforced) update (`PUT /:id`) & delete (`DELETE /:id`)
- **Projects Frontend (`/projects`, `/projects/create`, `/projects/edit/:id`, `/projects/:id`):** All Projects / My Projects tabs, dedicated Project Details page with owner public profile card, reusable `TagEditor` for stacks & skills, and owner-only edit/delete confirmation
- **Team Model & Creation (`Team.js`, `/api/teams*`, `/teams`, `/teams/create`):** One-team-per-project (`unique` `project` ref), server-enforced project-owner check (`403`), automatic `leader` & unique `members` assignment via `pre('validate')` hook, All Teams / My Teams tabs, and Create Team form selecting from owned projects
- **Team Join Requests (`JoinRequest.js`, `joinRequestController.js`, `/teams/:teamId/requests`, `/join-requests/my`):** Partial unique index preventing duplicate pending requests, optional MongoDB transactions + atomic capacity predicates (`$expr`) preventing concurrent over-capacity bugs, Request to Join cards, Sent Requests cancellation, and Leader Inbox Accept/Reject actions
- **Team Member Management (`teamController.js`, `TeamDetailsPage.jsx`, `TeamMembers.jsx`, `/teams/:teamId`):** View populated member profiles & leader badge (`GET /api/teams/:teamId/members`), leader-only member removal with atomic `$pull` & `'Full' -> 'Open'` sync (`DELETE /api/teams/:teamId/members/:userId`), ordinary member self-leave blocking leader exit (`DELETE /api/teams/:teamId/leave`), and validated leader-only team edits (`PUT /api/teams/:teamId` preventing `maxMembers < members.length`)
- **Team Collaboration Requests (`CollaborationRequest.js`, `collaborationController.js`, `/collaborations`, `/collaborations/requests`):** Cross-team collaboration discovery with `GET /api/teams` search (team name & project title) & `excludeOwn=true`, symmetric `teamPairKey` partial unique index blocking bidirectional duplicates, leader-enforced `POST /api/collaborations`, `GET /sent` & `GET /received` (with `?teamId=` leader check), atomic `PATCH /accept` & `PATCH /reject`, and history-preserving `DELETE /:requestId` cancel

## API Endpoints Summary

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Verify Express backend status |
| `POST` | `/api/auth/register` | Public | Register student account (hashes password) |
| `POST` | `/api/auth/login` | Public | Authenticate student & issue JWT |
| `GET` | `/api/auth/me` | Private | Fetch authenticated student summary |
| `GET` | `/api/profile/me` | Private | Fetch logged-in student's full profile |
| `PUT` | `/api/profile/me` | Private | Update editable profile fields, skills & interests |
| `GET` | `/api/developers` | Private | Search, filter, score, sort & paginate student developers |
| `POST` | `/api/projects` | Private | Publish a new student project (owner auto-assigned) |
| `GET` | `/api/projects` | Private | List all student projects with safe owner details |
| `GET` | `/api/projects/my` | Private | List projects created by the logged-in student |
| `GET` | `/api/projects/:id` | Private | Fetch single project details by ObjectId |
| `PUT` | `/api/projects/:id` | Private | Update own project (`403` for non-owners) |
| `DELETE` | `/api/projects/:id` | Private | Delete own project (`403` for non-owners) |
| `POST` | `/api/teams` | Private | Create team for own project (`403` non-owner, `409` duplicate) |
| `GET` | `/api/teams` | Private | List all teams with safe project, leader & member details |
| `GET` | `/api/teams/my` | Private | List teams led or joined by the logged-in student |
| `GET` | `/api/teams/:teamId/members` | Private | Fetch team details and populated member roster (public fields only) |
| `DELETE` | `/api/teams/:teamId/members/:userId` | Private | Remove member from team (team leader only; blocks self-removal) |
| `DELETE` | `/api/teams/:teamId/leave` | Private | Leave a joined team (ordinary members only; blocks team leader) |
| `PUT` | `/api/teams/:teamId` | Private | Update team name, description & `maxMembers` (leader only) |
| `POST` | `/api/teams/:teamId/join-requests` | Private | Send a join request to an open team |
| `GET` | `/api/join-requests/my` | Private | List join requests sent by the logged-in student |
| `GET` | `/api/teams/:teamId/join-requests` | Private | View pending incoming requests (team leader only) |
| `DELETE` | `/api/join-requests/:requestId` | Private | Cancel own pending join request |
| `PATCH` | `/api/join-requests/:requestId/accept` | Private | Accept request & atomically add student (leader only) |
| `PATCH` | `/api/join-requests/:requestId/reject` | Private | Reject pending request (leader only) |
| `POST` | `/api/collaborations` | Private | Send team collaboration request (sending team leader only) |
| `GET` | `/api/collaborations/sent` | Private | View sent collaboration requests for teams you lead |
| `GET` | `/api/collaborations/received` | Private | View received collaboration requests for teams you lead |
| `PATCH` | `/api/collaborations/:requestId/accept` | Private | Accept incoming collaboration request (receiving team leader only) |
| `PATCH` | `/api/collaborations/:requestId/reject` | Private | Reject incoming collaboration request (receiving team leader only) |
| `DELETE` | `/api/collaborations/:requestId` | Private | Cancel pending sent collaboration request (sending team leader only) |

## Getting Started

### 1. Configure Backend Environment Variables

Create `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1d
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
