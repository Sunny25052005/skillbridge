import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Crown,
  FolderKanban,
  Loader2,
  LogIn,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  fetchMyTeams,
  fetchTeams,
  getMyProfile,
} from '../../services/api';
import { formatProjectDate } from '../projects/projectUtils';
import './Teams.css';

const getTeamStatusClass = (status) => {
  if (status === 'Full') return 'team-status--full';
  if (status === 'Closed') return 'team-status--closed';
  return 'team-status--open';
};

export default function TeamsPage() {
  const location = useLocation();
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [activeTab, setActiveTab] = useState('all');
  const [currentUserId, setCurrentUserId] = useState('');

  const [allTeams, setAllTeams] = useState([]);
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [successMsg] = useState(() => location.state?.successMessage || '');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadTeams = async () => {
      try {
        const [profileRes, allRes, myRes] = await Promise.all([
          getMyProfile(),
          fetchTeams(controller.signal),
          fetchMyTeams(controller.signal),
        ]);
        setCurrentUserId(profileRes?.profile?.id || '');
        setAllTeams(Array.isArray(allRes?.data) ? allRes.data : []);
        setMyTeams(Array.isArray(myRes?.data) ? myRes.data : []);
        setError('');
        setLoading(false);
      } catch (err) {
        if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') {
          return;
        }
        if (err.response?.status === 401) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken('');
        }
        setError(
          err.response?.data?.message ||
            'Unable to fetch teams. Please check your connection and try again.'
        );
        setLoading(false);
      }
    };

    loadTeams();
    return () => controller.abort();
  }, [token, refreshTick]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRefreshTick((prev) => prev + 1);
  };

  if (!token) {
    return (
      <section className="card teams-auth-card">
        <div className="stat-card__icon" aria-hidden="true">
          <LogIn size={22} />
        </div>
        <span className="badge badge--indigo">Authentication Required</span>
        <h1 className="coming-soon-card__title">
          Sign In to Explore &amp; Create Teams
        </h1>
        <p className="coming-soon-card__desc">
          Team creation requires your student JWT so SkillBridge can assign you
          as team leader and verify project ownership.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  const displayedTeams = activeTab === 'my' ? myTeams : allTeams;

  return (
    <div className="teams-page">
      <section className="card teams-header-card">
        <div className="teams-header-top">
          <div className="teams-title-row">
            <div className="stat-card__icon" aria-hidden="true">
              <Users size={22} />
            </div>
            <div>
              <h1 className="section-title">Collaboration Teams</h1>
              <p className="section-subtitle">
                Form a team for your SkillBridge project or browse active
                student teams.
              </p>
            </div>
          </div>

          <Link to="/teams/create" className="btn btn--primary">
            <Plus size={16} />
            <span>Create Team</span>
          </Link>
        </div>

        <div className="teams-tabs" role="tablist" aria-label="Team views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`teams-tab ${
              activeTab === 'all' ? 'teams-tab--active' : ''
            }`}
            onClick={() => setActiveTab('all')}
          >
            <span>All Teams</span>
            <span className="teams-tab__count">{allTeams.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'my'}
            className={`teams-tab ${
              activeTab === 'my' ? 'teams-tab--active' : ''
            }`}
            onClick={() => setActiveTab('my')}
          >
            <span>My Teams</span>
            <span className="teams-tab__count">{myTeams.length}</span>
          </button>
        </div>

        {successMsg && (
          <div className="status-banner status-banner--connected" role="status">
            <CheckCircle2 size={18} />
            <div>
              <strong>Success</strong>
              <p>{successMsg}</p>
            </div>
          </div>
        )}
      </section>

      {error && (
        <section className="card teams-error-card" role="alert">
          <div className="status-banner status-banner--disconnected">
            <AlertCircle size={18} />
            <div>
              <strong>Could not load teams</strong>
              <p>{error}</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleRetry}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </section>
      )}

      {loading && (
        <section className="card teams-state-card" role="status">
          <Loader2 size={28} className="spin" />
          <h2>Loading teams...</h2>
          <p>Fetching teams, leaders, and member lists from MongoDB.</p>
        </section>
      )}

      {!loading && !error && displayedTeams.length === 0 && (
        <section className="card teams-state-card">
          <div className="stat-card__icon" aria-hidden="true">
            <Users size={22} />
          </div>
          <h2>
            {activeTab === 'my'
              ? 'You are not in any teams yet'
              : 'No teams created yet'}
          </h2>
          <p>
            {activeTab === 'my'
              ? 'Create a team for one of your SkillBridge projects to get started.'
              : 'Be the first student to launch a collaboration team on SkillBridge.'}
          </p>
          <Link to="/teams/create" className="btn btn--primary">
            <Plus size={16} />
            <span>Create a Team</span>
          </Link>
        </section>
      )}

      {!loading && displayedTeams.length > 0 && (
        <div className="teams-grid">
          {displayedTeams.map((team) => {
            const leaderId = team.leader?._id || team.leader;
            const isLeader =
              Boolean(currentUserId) &&
              String(leaderId) === String(currentUserId);
            const memberCount = Array.isArray(team.members)
              ? team.members.length
              : 0;

            return (
              <article key={team._id} className="card team-card">
                <div className="team-card__header">
                  <div>
                    <h2 className="team-card__name">{team.name}</h2>
                    {team.project?._id ? (
                      <Link
                        to={`/projects/${team.project._id}`}
                        className="team-card__project-link"
                      >
                        <FolderKanban size={14} aria-hidden="true" />
                        <span>{team.project.title}</span>
                      </Link>
                    ) : (
                      <span className="team-card__project-link">
                        <FolderKanban size={14} aria-hidden="true" />
                        <span>Project linked</span>
                      </span>
                    )}
                  </div>

                  <span
                    className={`team-status-badge ${getTeamStatusClass(
                      team.status
                    )}`}
                  >
                    {team.status}
                  </span>
                </div>

                <p className="team-card__desc">{team.description}</p>

                <div className="team-card__members-box">
                  <div className="team-card__members-header">
                    <span className="team-card__label">Team Members</span>
                    <span className="team-card__capacity">
                      {memberCount} / {team.maxMembers} Members
                    </span>
                  </div>

                  <div className="team-card__member-list">
                    {(team.members || []).map((member) => {
                      const memberIsLeader =
                        String(member._id) === String(leaderId);
                      return (
                        <span
                          key={member._id}
                          className={`team-member-pill ${
                            memberIsLeader ? 'team-member-pill--leader' : ''
                          }`}
                        >
                          {memberIsLeader && (
                            <Crown size={12} aria-hidden="true" />
                          )}
                          <span>{member.name || 'Student Member'}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="team-card__meta">
                  <span className="team-card__meta-item">
                    <Crown size={14} aria-hidden="true" />
                    <span>
                      Leader: {team.leader?.name || 'SkillBridge Student'}
                      {isLeader ? ' (You)' : ''}
                    </span>
                  </span>
                  <span className="team-card__meta-item">
                    <Calendar size={14} aria-hidden="true" />
                    <span>{formatProjectDate(team.createdAt)}</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
