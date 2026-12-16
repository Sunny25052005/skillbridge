import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ComingSoon from './components/common/ComingSoon';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/dashboard/DashboardPage';
import DiscoverPage from './pages/discover/DiscoverPage';
import ProfilePage from './pages/profile/ProfilePage';
import CreateProjectPage from './pages/projects/CreateProjectPage';
import ProjectDetailsPage from './pages/projects/ProjectDetailsPage';
import ProjectsPage from './pages/projects/ProjectsPage';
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
          <Route
            path="/teams"
            element={
              <ComingSoon
                title="My Teams"
                description="Team creation, role invitations, and hackathon collaboration rooms will be implemented in upcoming lessons."
              />
            }
          />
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
