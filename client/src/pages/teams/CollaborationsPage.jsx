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
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  fetchMyTeams,
  fetchReceivedCollaborations,
  fetchSentCollaborations,
  fetchTeams,
  getMyProfile,
  sendCollaborationRequest,
} from '../../services/api';
import { formatProjectDate } from '../projects/projectUtils';
import './Collaborations.css';
import './Teams.css';

export default function CollaborationsPage() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [currentUserId, setCurrentUserId] = useState('');
  const [myTeams, setMyTeams] = useState([]);
  const [discoverTeams, setDiscoverTeams] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // Composer state
  const [openReceiverId, setOpenReceiverId] = useState('');
  const [selectedSenderTeamId, setSelectedSenderTeamId] = useState('');
  const [collabMessage, setCollabMessage] = useState('');
  const [submittingId, setSubmittingId] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== nextSearch && token) {
          setSearching(true);
        }
        return nextSearch;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, token]);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadData = async () => {
      try {
        const [profileRes, myTeamsRes, discoverRes, sentRes, receivedRes] =
          await Promise.all([
            getMyProfile(controller.signal),
            fetchMyTeams(controller.signal),
            fetchTeams(
              {
                excludeOwn: 'true',
                ...(debouncedSearch ? { search: debouncedSearch } : {}),
              },
              controller.signal
            ),
            fetchSentCollaborations(controller.signal),
            fetchReceivedCollaborations(controller.signal),
          ]);

        if (controller.signal.aborted) return;

        const userId = profileRes?.profile?.id || '';
        const mine = Array.isArray(myTeamsRes?.data) ? myTeamsRes.data : [];
        const led = mine.filter(
          (t) => String(t.leader?._id || t.leader) === String(userId)
        );

        setCurrentUserId(userId);
        setMyTeams(mine);
        setDiscoverTeams(
          Array.isArray(discoverRes?.data) ? discoverRes.data : []
        );
        setSentRequests(Array.isArray(sentRes?.data) ? sentRes.data : []);
        setReceivedRequests(
          Array.isArray(receivedRes?.data) ? receivedRes.data : []
        );
        setSelectedSenderTeamId((prev) => prev || led[0]?._id || '');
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
        setError(
          err.response?.data?.message ||
            'Unable to load teams for collaboration.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setSearching(false);
        }
      }
    };

    loadData();
    return () => controller.abort();
  }, [token, debouncedSearch, refreshTick]);

  const ledTeams = useMemo(
    () =>
      myTeams.filter(
        (team) =>
          String(team.leader?._id || team.leader) === String(currentUserId)
      ),
    [myTeams, currentUserId]
  );

  // Map other teamId -> active status ('Pending' or 'Accepted') across led teams
  const activeCollabByTeamId = useMemo(() => {
    const map = new Map();
    const record = (otherId, status) => {
      if (!otherId) return;
      const key = String(otherId);
      if (status === 'Accepted' || !map.has(key)) {
        map.set(key, status);
      }
    };

    for (const req of sentRequests) {
      if (req.status === 'Pending' || req.status === 'Accepted') {
        record(req.receiverTeam?._id || req.receiverTeam, req.status);
      }
    }
    for (const req of receivedRequests) {
      if (req.status === 'Pending' || req.status === 'Accepted') {
        record(req.senderTeam?._id || req.senderTeam, req.status);
      }
    }
    return map;
  }, [sentRequests, receivedRequests]);

  const pendingIncomingCount = useMemo(
    () => receivedRequests.filter((r) => r.status === 'Pending').length,
    [receivedRequests]
  );
  const pendingSentCount = useMemo(
    () => sentRequests.filter((r) => r.status === 'Pending').length,
    [sentRequests]
  );

  const handleOpenComposer = (receiverTeamId) => {
    setOpenReceiverId(receiverTeamId);
    setCollabMessage('');
    setError('');
    setSuccessMsg('');
    if (ledTeams.length > 0 && !ledTeams.some((t) => t._id === selectedSenderTeamId)) {
      setSelectedSenderTeamId(ledTeams[0]._id);
    }
  };

  const handleSendCollaboration = async (event, receiverTeamId) => {
    event.preventDefault();
    if (!selectedSenderTeamId) {
      setError('Please select one of your led teams to send the request from.');
      return;
    }

    setSubmittingId(receiverTeamId);
    setError('');
    setSuccessMsg('');

    try {
      const res = await sendCollaborationRequest({
        senderTeam: selectedSenderTeamId,
        receiverTeam: receiverTeamId,
        message: collabMessage.trim(),
      });
      setSuccessMsg(
        res?.message || 'Collaboration request sent successfully!'
      );
      setOpenReceiverId('');
      setCollabMessage('');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message || 'Failed to send collaboration request.'
      );
    } finally {
      setSubmittingId('');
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
          Sign In to Discover Collaborating Teams
        </h1>
        <p className="coming-soon-card__desc">
          Sign in with your student account to discover teams, send
          team-to-team collaboration proposals, and coordinate projects.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  return (
    <div className="collab-page">
      <section className="card teams-header-card">
        <div className="teams-header-top">
          <div className="teams-title-row">
            <div className="stat-card__icon" aria-hidden="true">
              <Handshake size={22} />
            </div>
            <div>
              <h1 className="section-title">Team Collaborations</h1>
              <p className="section-subtitle">
                Discover other student teams and send collaboration requests to
                build together.
              </p>
            </div>
          </div>

          <div className="teams-header-actions">
            <Link to="/collaborations/requests" className="btn btn--primary">
              <Inbox size={16} />
              <span>
                Collaboration Requests
                {pendingIncomingCount + pendingSentCount > 0
                  ? ` (${pendingIncomingCount} in · ${pendingSentCount} out)`
                  : ''}
              </span>
            </Link>

            <Link to="/teams" className="btn btn--secondary">
              <Users size={15} />
              <span>My Teams</span>
            </Link>
          </div>
        </div>

        <div className="collab-search-bar">
          <div className="collab-search-input-wrap">
            <Search
              size={16}
              className="collab-search-icon"
              aria-hidden="true"
            />
            <input
              type="text"
              className="collab-search-input"
              placeholder="Search teams by team name or project title..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search teams by team name or project title"
            />
            {searchInput && (
              <button
                type="button"
                className="collab-search-clear"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {searching && (
            <span className="collab-note" role="status">
              Searching teams...
            </span>
          )}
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

        {error && !loading && (
          <div className="status-banner status-banner--disconnected" role="alert">
            <AlertCircle size={18} />
            <div>
              <strong>Notice</strong>
              <p>{error}</p>
            </div>
          </div>
        )}
      </section>

      {!loading && ledTeams.length === 0 && (
        <div className="card" style={{ padding: '16px 20px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <p className="collab-note" style={{ margin: 0 }}>
              Only team leaders can initiate team-to-team collaboration requests.
              Create a team for one of your projects to collaborate with other
              teams.
            </p>
            <Link to="/teams/create" className="btn btn--secondary btn--sm">
              <Plus size={14} />
              <span>Create Team</span>
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <section className="card teams-state-card">
          <Loader2 size={28} className="spin" aria-hidden="true" />
          <h2 className="section-title">Loading Teams...</h2>
          <p className="section-subtitle">
            Fetching teams open for collaboration from SkillBridge.
          </p>
        </section>
      ) : error && discoverTeams.length === 0 ? (
        <section className="card teams-state-card">
          <AlertCircle size={28} aria-hidden="true" />
          <h2 className="section-title">Could Not Load Teams</h2>
          <p className="section-subtitle">{error}</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              setLoading(true);
              setError('');
              setRefreshTick((prev) => prev + 1);
            }}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </section>
      ) : discoverTeams.length === 0 ? (
        <section className="card teams-state-card">
          <Handshake size={28} aria-hidden="true" />
          <h2 className="section-title">
            {debouncedSearch
              ? 'No matching teams found'
              : 'No external teams available yet'}
          </h2>
          <p className="section-subtitle">
            {debouncedSearch
              ? `No other teams matched "${debouncedSearch}". Try another team name or project title.`
              : 'Other students have not formed external teams yet. Check back soon!'}
          </p>
          {debouncedSearch && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setSearchInput('')}
            >
              Clear Search
            </button>
          )}
        </section>
      ) : (
        <div className="teams-grid">
          {discoverTeams.map((team) => {
            const members = Array.isArray(team.members) ? team.members : [];
            const techStack = Array.isArray(team.project?.techStack)
              ? team.project.techStack
              : [];
            const requiredSkills = Array.isArray(team.project?.requiredSkills)
              ? team.project.requiredSkills
              : [];
            const collabStatus = activeCollabByTeamId.get(String(team._id));
            const isComposing = openReceiverId === team._id;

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

                  <span className="badge badge--indigo">
                    {members.length} / {team.maxMembers} Members
                  </span>
                </div>

                <p className="team-card__desc">{team.description}</p>

                {(techStack.length > 0 || requiredSkills.length > 0) && (
                  <div className="collab-skills-block">
                    <span className="team-card__label">
                      Technologies &amp; Skills
                    </span>
                    <div className="collab-tags-list">
                      {techStack.map((tech) => (
                        <span key={`t-${tech}`} className="collab-tag">
                          {tech}
                        </span>
                      ))}
                      {requiredSkills.map((skill) => (
                        <span
                          key={`s-${skill}`}
                          className="collab-tag collab-tag--skill"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="team-card__meta">
                  <span className="team-card__meta-item">
                    <Crown size={14} aria-hidden="true" />
                    <span>
                      Leader: {team.leader?.name || 'SkillBridge Student'}
                    </span>
                  </span>
                  <span className="team-card__meta-item">
                    <Calendar size={14} aria-hidden="true" />
                    <span>{formatProjectDate(team.createdAt)}</span>
                  </span>
                </div>

                {isComposing && ledTeams.length > 0 && (
                  <form
                    className="collab-composer"
                    onSubmit={(e) => handleSendCollaboration(e, team._id)}
                  >
                    <p className="collab-composer__title">
                      Propose Collaboration to {team.name}
                    </p>

                    <div className="collab-composer__field">
                      <label htmlFor={`sender-team-${team._id}`}>
                        Your Sending Team
                      </label>
                      <select
                        id={`sender-team-${team._id}`}
                        value={selectedSenderTeamId}
                        onChange={(e) => setSelectedSenderTeamId(e.target.value)}
                      >
                        {ledTeams.map((myLed) => (
                          <option key={myLed._id} value={myLed._id}>
                            {myLed.name}
                            {myLed.project?.title
                              ? ` (${myLed.project.title})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="collab-composer__field">
                      <label htmlFor={`collab-msg-${team._id}`}>
                        Collaboration Message (optional, max 500 chars)
                      </label>
                      <textarea
                        id={`collab-msg-${team._id}`}
                        rows={2}
                        maxLength={500}
                        value={collabMessage}
                        onChange={(e) => setCollabMessage(e.target.value)}
                        placeholder="Explain how your teams can collaborate, share APIs, or co-build..."
                      />
                    </div>

                    <div className="team-join-composer__actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        disabled={submittingId === team._id}
                        onClick={() => setOpenReceiverId('')}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn btn--primary btn--sm"
                        disabled={submittingId === team._id}
                      >
                        <Send size={13} />
                        <span>
                          {submittingId === team._id
                            ? 'Sending...'
                            : 'Send Collaboration Request'}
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
                    <span>View Team</span>
                  </Link>

                  {collabStatus === 'Accepted' ? (
                    <span className="team-status-badge team-status--open">
                      <CheckCircle2 size={12} style={{ marginRight: 5 }} />
                      Collaborating
                    </span>
                  ) : collabStatus === 'Pending' ? (
                    <div className="team-card__pending-row">
                      <span className="team-status-badge team-status--full">
                        <Clock size={12} style={{ marginRight: 5 }} />
                        Request Pending
                      </span>
                      <Link
                        to="/collaborations/requests"
                        className="btn btn--secondary btn--sm"
                      >
                        Manage
                      </Link>
                    </div>
                  ) : (
                    ledTeams.length > 0 &&
                    !isComposing && (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => handleOpenComposer(team._id)}
                      >
                        <Handshake size={14} />
                        <span>Collaborate</span>
                      </button>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
