import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ComingSoon from './components/common/ComingSoon';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/dashboard/DashboardPage';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route
            path="/discover"
            element={
              <ComingSoon
                title="Discover Developers"
                description="Skill-based developer search and teammate filtering will be implemented after authentication and student profiles are built."
              />
            }
          />
          <Route
            path="/projects"
            element={
              <ComingSoon
                title="Projects Showcase"
                description="Publishing projects, tagging tech stacks, and browsing student builds will be implemented in upcoming lessons."
              />
            }
          />
          <Route
            path="/teams"
            element={
              <ComingSoon
                title="My Teams"
                description="Team creation, role invitations, and hackathon collaboration rooms will be implemented in upcoming lessons."
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ComingSoon
                title="Developer Profile"
                description="Your personal developer bio, skill tags, GitHub links, and portfolio will be built once user accounts are added."
              />
            }
          />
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
