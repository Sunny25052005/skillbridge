import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  FolderKanban,
  Handshake,
  Inbox,
  Loader2,
  LogIn,
  Plus,
  RefreshCw,
  Send,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  fetchMySentRequests,
  fetchMyTeams,
  fetchTeams,
  getMyProfile,
  sendTeamJoinRequest,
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
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    () => location.state?.successMessage || ''
  );
  const [refreshTick, setRefreshTick] = useState(0);

  // Join-request composer state per team card
  const [openRequestTeamId, setOpenRequestTeamId] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [submittingTeamId, setSubmittingTeamId] = useState('');

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadTeams = async () => {
      try {
        const [profileRes, allRes, myRes, sentRes] = await Promise.all([
          getMyProfile(controller.signal),
          fetchTeams(controller.signal),
          fetchMyTeams(controller.signal),
          fetchMySentRequests(controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setCurrentUserId(profileRes?.profile?.id || '');
        setAllTeams(Array.isArray(allRes?.data) ? allRes.data : []);
        setMyTeams(Array.isArray(myRes?.data) ? myRes.data : []);
        setSentRequests(Array.isArray(sentRes?.data) ? sentRes.data : []);
        setError('');
        setLoading(false);
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.code === 'ERR_CANCELED' ||
          err.name === 'CanceledError'
        ) {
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

  const handleOpenComposer = (teamId) => {
    setError('');
    setSuccessMsg('');
    setOpenRequestTeamId(teamId);
    setRequestMessage('');
  };

  const handleSendJoinRequest = async (event, teamId) => {
    event.preventDefault();
    setSubmittingTeamId(teamId);
    setError('');
    setSuccessMsg('');

    try {
      const res = await sendTeamJoinRequest(teamId, requestMessage.trim());
      setOpenRequestTeamId('');
      setRequestMessage('');
      setSuccessMsg(res?.message || 'Join request sent successfully!');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(err.response?.data?.message || 'Failed to send join request.');
    } finally {
      setSubmittingTeamId('');
    }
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
          Team creation and join requests require your student JWT so
          SkillBridge can assign leaders and track applications securely.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  const pendingTeamIds = new Set(
    sentRequests
      .filter((req) => req.status === 'Pending')
      .map((req) => String(req.team?._id || req.team))
  );
  const pendingSentCount = pendingTeamIds.size;
  const leadsAnyTeam = myTeams.some(
    (team) => String(team.leader?._id || team.leader) === String(currentUserId)
  );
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
                Browse active student teams, request to join open spots, or form
                a team for your project.
              </p>
            </div>
          </div>

          <div className="teams-header-actions">
            <Link to="/collaborations" className="btn btn--secondary">
              <Handshake size={15} />
              <span>Collaborations</span>
            </Link>

            <Link to="/join-requests/my" className="btn btn--secondary">
              <Send size={15} />
              <span>
                Sent Requests{pendingSentCount > 0 ? ` (${pendingSentCount})` : ''}
              </span>
            </Link>

            {leadsAnyTeam && (
              <Link to="/join-requests" className="btn btn--secondary">
                <Inbox size={15} />
                <span>Incoming Requests</span>
              </Link>
            )}

            <Link to="/teams/create" className="btn btn--primary">
              <Plus size={16} />
              <span>Create Team</span>
            </Link>
          </div>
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
              <strong>Team Action Error</strong>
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
              ? 'Create a team for one of your SkillBridge projects or request to join an open team.'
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
            const members = Array.isArray(team.members) ? team.members : [];
            const memberCount = members.length;
            const isMember =
              Boolean(currentUserId) &&
              members.some(
                (member) =>
                  String(member._id || member) === String(currentUserId)
              );
            const availableSpots = Math.max(0, team.maxMembers - memberCount);
            const hasPendingRequest = pendingTeamIds.has(String(team._id));
            const canRequestJoin =
              !isLeader &&
              !isMember &&
              !hasPendingRequest &&
              team.status === 'Open' &&
              availableSpots > 0;
            const isComposing = openRequestTeamId === team._id;

            return (
              <article key={team._id} className="card team-card">
                <div className="team-card__header">
                  <div>
                    <h2 className="team-card__name">
                      <Link
                        to={`/teams/${team._id}`}
                        className="team-card__name-link"
                      >
                        {team.name}
                      </Link>
                    </h2>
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
                      {memberCount} / {team.maxMembers} Members ·{' '}
                      {availableSpots === 0
                        ? 'Full'
                        : `${availableSpots} ${
                            availableSpots === 1 ? 'spot' : 'spots'
                          } left`}
                    </span>
                  </div>

                  <div className="team-card__member-list">
                    {members.map((member) => {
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

                {isComposing && (
                  <form
                    className="team-join-composer"
                    onSubmit={(e) => handleSendJoinRequest(e, team._id)}
                  >
                    <label
                      htmlFor={`join-msg-${team._id}`}
                      className="team-join-composer__label"
                    >
                      Optional joining message (max 500 characters)
                    </label>
                    <textarea
                      id={`join-msg-${team._id}`}
                      rows={2}
                      maxLength={500}
                      value={requestMessage}
                      onChange={(e) => setRequestMessage(e.target.value)}
                      placeholder="Introduce your skills and how you'd like to help..."
                    />
                    <div className="team-join-composer__actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        disabled={submittingTeamId === team._id}
                        onClick={() => setOpenRequestTeamId('')}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn btn--primary btn--sm"
                        disabled={submittingTeamId === team._id}
                      >
                        <Send size={13} />
                        <span>
                          {submittingTeamId === team._id
                            ? 'Sending...'
                            : 'Send Request'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="team-card__actions">
                  <Link
                    to={`/teams/${team._id}`}
                    className="btn btn--secondary btn--sm"
                  >
                    <Eye size={14} />
                    <span>Team Details</span>
                  </Link>

                  {isLeader ? (
                    <Link
                      to={`/teams/${team._id}/requests`}
                      className="btn btn--secondary btn--sm"
                    >
                      <Inbox size={14} />
                      <span>Manage Requests</span>
                    </Link>
                  ) : isMember ? (
                    <span className="badge badge--indigo">Joined Member</span>
                  ) : hasPendingRequest ? (
                    <div className="team-card__pending-row">
                      <span className="team-status-badge team-status--full">
                        <Clock size={12} style={{ marginRight: 5 }} />
                        Request Pending
                      </span>
                      <Link
                        to="/join-requests/my"
                        className="btn btn--secondary btn--sm"
                      >
                        View Sent Requests
                      </Link>
                    </div>
                  ) : canRequestJoin && !isComposing ? (
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => handleOpenComposer(team._id)}
                    >
                      <UserPlus size={14} />
                      <span>Request to Join</span>
                    </button>
                  ) : !canRequestJoin && !isComposing ? (
                    <span className="badge badge--neutral">
                      Not accepting requests
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
