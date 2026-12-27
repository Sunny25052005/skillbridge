import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Inbox,
  Loader2,
  LogIn,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  acceptJoinRequest,
  fetchIncomingRequests,
  fetchMyTeams,
  getMyProfile,
  rejectJoinRequest,
} from '../../services/api';
import { formatProjectDate } from '../projects/projectUtils';
import './JoinRequests.css';
import './MyRequests.css';
import './Teams.css';

export default function JoinRequestsPage() {
  const { teamId: routeTeamId } = useParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [ledTeams, setLedTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(routeTeamId || '');
  const [requests, setRequests] = useState([]);

  const [loadingTeams, setLoadingTeams] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [processingId, setProcessingId] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // 1. Load teams led by the authenticated user
  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadLeaderTeams = async () => {
      try {
        const [profileRes, myTeamsRes] = await Promise.all([
          getMyProfile(controller.signal),
          fetchMyTeams(controller.signal),
        ]);
        if (controller.signal.aborted) return;
        const userId = profileRes?.profile?.id || '';
        const allMyTeams = Array.isArray(myTeamsRes?.data) ? myTeamsRes.data : [];
        const owned = allMyTeams.filter(
          (team) => String(team.leader?._id || team.leader) === String(userId)
        );
        setLedTeams(owned);

        const preferredId = routeTeamId || owned[0]?._id || '';
        setSelectedTeamId(preferredId);
        setError('');
        setLoadingTeams(false);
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
          err.response?.data?.message || 'Unable to load your led teams.'
        );
        setLoadingTeams(false);
      }
    };

    loadLeaderTeams();
    return () => controller.abort();
  }, [token, routeTeamId, refreshTick]);

  // 2. Load incoming pending requests for the selected team
  useEffect(() => {
    if (!token || !selectedTeamId) {
      return undefined;
    }
    const controller = new AbortController();

    const loadIncoming = async () => {
      try {
        const res = await fetchIncomingRequests(selectedTeamId, controller.signal);
        if (controller.signal.aborted) return;
        setRequests(Array.isArray(res?.data) ? res.data : []);
        setError('');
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
        setRequests([]);
        setError(
          err.response?.data?.message ||
            'Unable to fetch incoming join requests for this team.'
        );
      } finally {
        setLoadingRequests(false);
      }
    };

    loadIncoming();
    return () => controller.abort();
  }, [token, selectedTeamId, refreshTick]);

  const handleTeamSelect = (nextId) => {
    setError('');
    setSuccessMsg('');
    setLoadingRequests(true);
    setSelectedTeamId(nextId);
    if (routeTeamId) {
      navigate(`/teams/${nextId}/requests`, { replace: true });
    }
  };

  const handleDecision = async (requestId, action) => {
    setProcessingId(requestId);
    setError('');
    setSuccessMsg('');

    try {
      const res =
        action === 'accept'
          ? await acceptJoinRequest(requestId)
          : await rejectJoinRequest(requestId);

      setSuccessMsg(
        res?.message ||
          (action === 'accept'
            ? 'Join request accepted!'
            : 'Join request rejected.')
      );
      setLoadingRequests(true);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message || `Failed to ${action} join request.`
      );
    } finally {
      setProcessingId('');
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
          Sign In to Review Join Requests
        </h1>
        <p className="coming-soon-card__desc">
          Team leaders must be signed in to review, accept, or reject incoming
          join requests.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  const activeTeam = ledTeams.find(
    (team) => String(team._id) === String(selectedTeamId)
  );
  const memberCount = activeTeam?.members?.length || 0;
  const maxMembers = activeTeam?.maxMembers || 0;
  const availableSpots = Math.max(0, maxMembers - memberCount);

  return (
    <div className="requests-page">
      <section className="card requests-header-card">
        <div className="requests-header__left">
          <div className="stat-card__icon" aria-hidden="true">
            <Inbox size={22} />
          </div>
          <div>
            <h1 className="section-title">Incoming Team Join Requests</h1>
            <p className="section-subtitle">
              Review student applications for teams you lead and accept or reject
              pending requests.
            </p>
          </div>
        </div>

        <div className="requests-header__actions">
          <Link to="/join-requests/my" className="btn btn--secondary">
            <Send size={16} />
            <span>Sent Requests</span>
          </Link>
          <Link to="/teams" className="btn btn--secondary">
            <ArrowLeft size={16} />
            <span>Back to Teams</span>
          </Link>
        </div>
      </section>

      {successMsg && (
        <div className="status-banner status-banner--connected" role="status">
          <CheckCircle2 size={18} />
          <div>
            <strong>Updated</strong>
            <p>{successMsg}</p>
          </div>
        </div>
      )}

      {error && (
        <section className="card teams-error-card" role="alert">
          <div className="status-banner status-banner--disconnected">
            <AlertCircle size={18} />
            <div>
              <strong>Action Error</strong>
              <p>{error}</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              setLoadingTeams(true);
              setLoadingRequests(true);
              setRefreshTick((prev) => prev + 1);
            }}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </section>
      )}

      {loadingTeams ? (
        <section className="card teams-state-card" role="status">
          <Loader2 size={28} className="spin" />
          <h2>Loading your teams...</h2>
          <p>Checking teams where you are the team leader.</p>
        </section>
      ) : ledTeams.length === 0 && !routeTeamId ? (
        <section className="card teams-state-card">
          <div className="stat-card__icon" aria-hidden="true">
            <Inbox size={22} />
          </div>
          <h2>You do not lead any teams yet</h2>
          <p>
            Only team leaders receive incoming join requests. Create a team for
            one of your projects to recruit collaborators.
          </p>
          <Link to="/teams/create" className="btn btn--primary">
            <span>Create a Team</span>
          </Link>
        </section>
      ) : (
        <>
          {ledTeams.length > 0 && (
            <section className="card incoming-team-bar">
              <div className="incoming-team-select-wrap">
                <label htmlFor="leader-team-select">Selected Team</label>
                <select
                  id="leader-team-select"
                  value={selectedTeamId}
                  onChange={(e) => handleTeamSelect(e.target.value)}
                >
                  {ledTeams.map((team) => (
                    <option key={team._id} value={team._id}>
                      {team.name} ({team.members?.length || 0}/{team.maxMembers})
                    </option>
                  ))}
                </select>
              </div>

              {activeTeam && (
                <div className="incoming-team-stats">
                  <span className="badge badge--indigo">
                    {memberCount} / {maxMembers} Members
                  </span>
                  <span className="badge badge--neutral">
                    {availableSpots}{' '}
                    {availableSpots === 1 ? 'Spot Left' : 'Spots Left'}
                  </span>
                </div>
              )}
            </section>
          )}

          {loadingRequests ? (
            <section className="card teams-state-card" role="status">
              <Loader2 size={28} className="spin" />
              <h2>Loading incoming requests...</h2>
              <p>Fetching pending join requests for this team.</p>
            </section>
          ) : !error && requests.length === 0 ? (
            <section className="card teams-state-card">
              <div className="stat-card__icon" aria-hidden="true">
                <Inbox size={22} />
              </div>
              <h2>No pending join requests</h2>
              <p>
                When other students request to join this team, their profile and
                message will appear here for review.
              </p>
            </section>
          ) : (
            <div className="requests-list">
              {requests.map((req) => {
                const requester = req.requester || {};
                const isBusy = processingId === req._id;

                return (
                  <article key={req._id} className="card request-card">
                    <div className="request-card__top">
                      <div>
                        <h2 className="request-card__title">
                          {requester.name || 'SkillBridge Student'}
                        </h2>
                        <p className="request-card__sub">
                          <Building2
                            size={13}
                            style={{ marginRight: 5, verticalAlign: 'middle' }}
                          />
                          {requester.college || 'College not specified'}
                        </p>
                      </div>

                      <span className="req-status-badge req-status--pending">
                        Pending
                      </span>
                    </div>

                    <div className="incoming-requester-info">
                      <span>
                        <GraduationCap
                          size={14}
                          style={{ marginRight: 5, verticalAlign: 'middle' }}
                        />
                        {requester.department || 'Department not specified'}
                        {requester.graduationYear
                          ? ` · Class of ${requester.graduationYear}`
                          : ''}
                      </span>

                      {requester.skills?.length > 0 && (
                        <div className="incoming-requester-skills">
                          {requester.skills.slice(0, 6).map((skill) => (
                            <span key={skill} className="incoming-skill-chip">
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <p className="request-card__message">
                      {req.message || 'No joining message included.'}
                    </p>

                    {(requester.github || requester.linkedin) && (
                      <div className="incoming-action-btns">
                        {requester.github && (
                          <a
                            href={requester.github}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn--secondary btn--sm"
                          >
                            <span>GitHub</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                        {requester.linkedin && (
                          <a
                            href={requester.linkedin}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn--secondary btn--sm"
                          >
                            <span>LinkedIn</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    )}

                    <div className="request-card__meta">
                      <span className="team-card__meta-item">
                        <Calendar size={14} aria-hidden="true" />
                        <span>Requested {formatProjectDate(req.createdAt)}</span>
                      </span>

                      <div className="incoming-action-btns">
                        <button
                          type="button"
                          className="btn btn--success btn--sm"
                          disabled={isBusy}
                          onClick={() => handleDecision(req._id, 'accept')}
                        >
                          <Check size={14} />
                          <span>{isBusy ? 'Processing...' : 'Accept'}</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn--danger btn--sm"
                          disabled={isBusy}
                          onClick={() => handleDecision(req._id, 'reject')}
                        >
                          <X size={14} />
                          <span>{isBusy ? 'Processing...' : 'Reject'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
