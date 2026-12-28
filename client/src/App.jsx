import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ComingSoon from './components/common/ComingSoon';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/dashboard/DashboardPage';
import DiscoverPage from './pages/discover/DiscoverPage';
import ProfilePage from './pages/profile/ProfilePage';
import CreateProjectPage from './pages/projects/CreateProjectPage';
import ProjectDetailsPage from './pages/projects/ProjectDetailsPage';
import ProjectsPage from './pages/projects/ProjectsPage';
import CreateTeamPage from './pages/teams/CreateTeamPage';
import CollaborationRequestsPage from './pages/teams/CollaborationRequestsPage';
import CollaborationsPage from './pages/teams/CollaborationsPage';
import JoinRequestsPage from './pages/teams/JoinRequestsPage';
import MyRequestsPage from './pages/teams/MyRequestsPage';
import TeamDetailsPage from './pages/teams/TeamDetailsPage';
import TeamsPage from './pages/teams/TeamsPage';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/create" element={<CreateProjectPage />} />
          <Route path="/projects/edit/:id" element={<CreateProjectPage />} />
          <Route path="/projects/:id" element={<ProjectDetailsPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/teams/create" element={<CreateTeamPage />} />
          <Route path="/teams/:teamId/requests" element={<JoinRequestsPage />} />
          <Route path="/teams/:teamId" element={<TeamDetailsPage />} />
          <Route path="/collaborations" element={<CollaborationsPage />} />
          <Route
            path="/collaborations/requests"
            element={<CollaborationRequestsPage />}
          />
          <Route path="/join-requests" element={<JoinRequestsPage />} />
          <Route path="/join-requests/my" element={<MyRequestsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route
            path="/settings"
            element={
              <ComingSoon
                title="Workspace Settings"
                description="Account preferences, notifications, and security settings will be added alongside authentication."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
