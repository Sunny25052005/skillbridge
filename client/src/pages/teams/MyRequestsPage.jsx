import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FolderKanban,
  Inbox,
  Loader2,
  LogIn,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  cancelJoinRequest,
  fetchMySentRequests,
} from '../../services/api';
import { formatProjectDate } from '../projects/projectUtils';
import './MyRequests.css';
import './Teams.css';

const getRequestStatusClass = (status) => {
  if (status === 'Accepted') return 'req-status--accepted';
  if (status === 'Rejected') return 'req-status--rejected';
  if (status === 'Cancelled') return 'req-status--cancelled';
  return 'req-status--pending';
};

export default function MyRequestsPage() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadSentRequests = async () => {
      try {
        const res = await fetchMySentRequests(controller.signal);
        if (controller.signal.aborted) return;
        setRequests(Array.isArray(res?.data) ? res.data : []);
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
            'Unable to load your sent join requests.'
        );
        setLoading(false);
      }
    };

    loadSentRequests();
    return () => controller.abort();
  }, [token, refreshTick]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRefreshTick((prev) => prev + 1);
  };

  const handleCancelRequest = async (requestId) => {
    setCancellingId(requestId);
    setError('');
    setSuccessMsg('');
    try {
      const res = await cancelJoinRequest(requestId);
      setSuccessMsg(res?.message || 'Join request cancelled successfully.');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message || 'Failed to cancel join request.'
      );
    } finally {
      setCancellingId('');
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
          Sign In to View Your Sent Requests
        </h1>
        <p className="coming-soon-card__desc">
          Sign in with your student account to track pending, accepted,
          rejected, and cancelled team join requests.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  return (
    <div className="requests-page">
      <section className="card requests-header-card">
        <div className="requests-header__left">
          <div className="stat-card__icon" aria-hidden="true">
            <Send size={22} />
          </div>
          <div>
            <h1 className="section-title">My Sent Join Requests</h1>
            <p className="section-subtitle">
              Track team applications you have sent and cancel pending requests.
            </p>
          </div>
        </div>

        <div className="requests-header__actions">
          <Link to="/join-requests" className="btn btn--secondary">
            <Inbox size={16} />
            <span>Leader Inbox</span>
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
              <strong>Request Error</strong>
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
          <h2>Loading sent requests...</h2>
          <p>Fetching your team join request history from MongoDB.</p>
        </section>
      )}

      {!loading && !error && requests.length === 0 && (
        <section className="card teams-state-card">
          <div className="stat-card__icon" aria-hidden="true">
            <Send size={22} />
          </div>
          <h2>No join requests sent yet</h2>
          <p>
            Browse available collaboration teams and click &ldquo;Request to
            Join&rdquo; on a team you want to contribute to.
          </p>
          <Link to="/teams" className="btn btn--primary">
            <span>Browse Teams</span>
          </Link>
        </section>
      )}

      {!loading && requests.length > 0 && (
        <div className="requests-list">
          {requests.map((req) => {
            const team = req.team || {};
            const project = team.project || {};
            const isPending = req.status === 'Pending';

            return (
              <article key={req._id} className="card request-card">
                <div className="request-card__top">
                  <div>
                    <h2 className="request-card__title">
                      {team.name || 'SkillBridge Team'}
                    </h2>
                    {project._id ? (
                      <Link
                        to={`/projects/${project._id}`}
                        className="team-card__project-link"
                      >
                        <FolderKanban size={14} aria-hidden="true" />
                        <span>{project.title}</span>
                      </Link>
                    ) : (
                      <p className="request-card__sub">Project unavailable</p>
                    )}
                  </div>

                  <span
                    className={`req-status-badge ${getRequestStatusClass(
                      req.status
                    )}`}
                  >
                    {req.status}
                  </span>
                </div>

                <p className="request-card__message">
                  {req.message || 'No joining message included.'}
                </p>

                <div className="request-card__meta">
                  <span>
                    Leader: {team.leader?.name || 'SkillBridge Student'}
                  </span>
                  <span className="team-card__meta-item">
                    <Calendar size={14} aria-hidden="true" />
                    <span>Sent {formatProjectDate(req.createdAt)}</span>
                  </span>
                </div>

                {isPending && (
                  <div className="request-card__actions">
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      disabled={cancellingId === req._id}
                      onClick={() => handleCancelRequest(req._id)}
                    >
                      <XCircle size={14} />
                      <span>
                        {cancellingId === req._id
                          ? 'Cancelling...'
                          : 'Cancel Request'}
                      </span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
