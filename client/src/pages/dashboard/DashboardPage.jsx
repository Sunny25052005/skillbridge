import {
  FolderGit2,
  Handshake,
  Rocket,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import GetStartedCard from '../../components/dashboard/GetStartedCard';
import StatCard from '../../components/dashboard/StatCard';
import SystemStatusCard from '../../components/dashboard/SystemStatusCard';

const PLACEHOLDER_STATS = [
  {
    title: 'Developer Community',
    value: '—',
    placeholderLabel: 'Placeholder • Day 2+',
    description:
      'Registered student developers and skill profiles will appear here once accounts are added.',
    icon: Users,
  },
  {
    title: 'Projects Published',
    value: '—',
    placeholderLabel: 'Placeholder • Upcoming',
    description:
      'Active open-source student builds and hackathon submissions will be tracked here.',
    icon: FolderGit2,
  },
  {
    title: 'Active Collaborations',
    value: '—',
    placeholderLabel: 'Placeholder • Upcoming',
    description:
      'Development teams and teammate match counts will appear here after team creation.',
    icon: Handshake,
  },
];

const GET_STARTED_PROMPTS = [
  {
    title: 'Set Up Developer Profile',
    description:
      'Add your technical skills, college year, GitHub handle, and hackathon interests so teammates can discover you.',
    actionLabel: 'Open Profile Preview',
    to: '/profile',
    icon: Wrench,
  },
  {
    title: 'Find Teammates',
    description:
      'Browse student developers by tech stack—React, Node.js, Python, UI/UX, or AI/ML—and build your dream squad.',
    actionLabel: 'Explore Discover Preview',
    to: '/discover',
    icon: UserPlus,
  },
  {
    title: 'Showcase Projects',
    description:
      'Publish project ideas, recruit collaborators, and share live demos with the SkillBridge community.',
    actionLabel: 'View Projects Preview',
    to: '/projects',
    icon: Rocket,
  },
];

export default function DashboardPage() {
  return (
    <div className="dashboard">
      <section className="welcome-banner">
        <div className="welcome-banner__content">
          <span className="badge badge--light">
            SkillBridge • Connect. Collaborate. Create.
          </span>
          <h1 className="welcome-banner__title">Welcome to SkillBridge</h1>
          <p className="welcome-banner__subtitle">
            Your student collaboration workspace is initialized. Explore the
            dashboard layout, test the light/dark theme toggle, and verify your
            live connection to the Express backend below.
          </p>
        </div>
      </section>

      <section aria-labelledby="overview-stats-heading">
        <div className="section-header">
          <h2 id="overview-stats-heading" className="section-title">
            Platform Overview
          </h2>
          <p className="section-subtitle">
            Placeholder metrics until authentication, profiles, and project
            APIs are built in upcoming lessons
          </p>
        </div>

        <div className="grid grid--3">
          {PLACEHOLDER_STATS.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      <section aria-labelledby="get-started-heading">
        <div className="section-header">
          <h2 id="get-started-heading" className="section-title">
            Get Started
          </h2>
          <p className="section-subtitle">
            Core workflows you will unlock as we build SkillBridge step by step
          </p>
        </div>

        <div className="grid grid--3">
          {GET_STARTED_PROMPTS.map((prompt) => (
            <GetStartedCard key={prompt.title} {...prompt} />
          ))}
        </div>
      </section>

      <SystemStatusCard />
    </div>
  );
}
