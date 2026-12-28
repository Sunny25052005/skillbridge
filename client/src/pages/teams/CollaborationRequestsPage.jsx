import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Handshake,
  Inbox,
  Loader2,
  LogIn,
  RefreshCw,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  acceptCollaborationRequest,
  cancelCollaborationRequest,
  fetchReceivedCollaborations,
  fetchSentCollaborations,
  rejectCollaborationRequest,
} from '../../services/api';
import { formatProjectDate } from '../projects/projectUtils';
import './CollaborationRequests.css';
import './MyRequests.css';
import './Teams.css';

const getStatusClass = (status) => {
  if (status === 'Accepted') return 'req-status--accepted';
  if (status === 'Rejected') return 'req-status--rejected';
  if (status === 'Cancelled') return 'req-status--cancelled';
  return 'req-status--pending';
};

export default function CollaborationRequestsPage() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [activeTab, setActiveTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [processingId, setProcessingId] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadRequests = async () => {
      try {
        const [receivedRes, sentRes] = await Promise.all([
          fetchReceivedCollaborations(controller.signal),
          fetchSentCollaborations(controller.signal),
        ]);
        if (controller.signal.aborted) return;

        setReceived(Array.isArray(receivedRes?.data) ? receivedRes.data : []);
        setSent(Array.isArray(sentRes?.data) ? sentRes.data : []);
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
            'Unable to load collaboration requests.'
        );
        setLoading(false);
      }
    };

    loadRequests();
    return () => controller.abort();
  }, [token, refreshTick]);

  const handleAction = async (requestId, actionType) => {
    setProcessingId(`${requestId}:${actionType}`);
    setError('');
    setSuccessMsg('');

    try {
      let res;
      if (actionType === 'accept') {
        res = await acceptCollaborationRequest(requestId);
      } else if (actionType === 'reject') {
        res = await rejectCollaborationRequest(requestId);
      } else {
        res = await cancelCollaborationRequest(requestId);
      }
      setSuccessMsg(res?.message || 'Collaboration request updated.');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message ||
          'Failed to process collaboration request.'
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
          Sign In to Manage Collaboration Requests
        </h1>
        <p className="coming-soon-card__desc">
          Sign in with your student account to review incoming collaboration
          proposals and track sent requests for teams you lead.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  const displayedList = activeTab === 'received' ? received : sent;

  return (
    <div className="collab-requests-page">
      <section className="card requests-header-card">
        <div className="requests-header__left">
          <div className="stat-card__icon" aria-hidden="true">
            <Handshake size={22} />
          </div>
          <div>
            <h1 className="section-title">Collaboration Requests</h1>
            <p className="section-subtitle">
              Accept or reject incoming team partnerships and manage your sent
              proposals.
            </p>
          </div>
        </div>

        <div className="requests-header__actions">
          <Link to="/collaborations" className="btn btn--secondary">
            <ArrowLeft size={16} />
            <span>Discover Teams</span>
          </Link>
          <Link to="/teams" className="btn btn--secondary">
            <span>My Teams</span>
          </Link>
        </div>

        <div className="teams-tabs" role="tablist" aria-label="Collaboration request tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'received'}
            className={`teams-tab ${
              activeTab === 'received' ? 'teams-tab--active' : ''
            }`}
            onClick={() => setActiveTab('received')}
          >
            <Inbox size={15} />
            <span>Received Requests</span>
            <span className="teams-tab__count">{received.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sent'}
            className={`teams-tab ${
              activeTab === 'sent' ? 'teams-tab--active' : ''
            }`}
            onClick={() => setActiveTab('sent')}
          >
            <Send size={15} />
            <span>Sent Requests</span>
            <span className="teams-tab__count">{sent.length}</span>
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

      {loading ? (
        <section className="card teams-state-card">
          <Loader2 size={28} className="spin" aria-hidden="true" />
          <h2 className="section-title">Loading Collaboration Requests...</h2>
          <p className="section-subtitle">
            Fetching sent and received collaboration requests for your teams.
          </p>
        </section>
      ) : error && displayedList.length === 0 ? (
        <section className="card teams-state-card">
          <AlertCircle size={28} aria-hidden="true" />
          <h2 className="section-title">Unable to Load Requests</h2>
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
      ) : displayedList.length === 0 ? (
        <section className="card teams-state-card">
          <Handshake size={28} aria-hidden="true" />
          <h2 className="section-title">
            {activeTab === 'received'
              ? 'No received collaboration requests yet'
              : 'No sent collaboration requests yet'}
          </h2>
          <p className="section-subtitle">
            {activeTab === 'received'
              ? 'When another team proposes a partnership with a team you lead, it will appear here.'
              : 'Discover teams on SkillBridge to propose your first cross-team collaboration.'}
          </p>
          <Link to="/collaborations" className="btn btn--primary">
            <Handshake size={16} />
            <span>Browse Teams to Collaborate</span>
          </Link>
        </section>
      ) : (
        <div className="requests-grid">
          {displayedList.map((item) => {
            const isPending = item.status === 'Pending';
            const isProcessing = processingId.startsWith(`${item._id}:`);

            return (
              <article key={item._id} className="card request-card">
                <div className="request-card__header">
                  <div className="collab-pair-row">
                    <span>{item.senderTeam?.name || 'Sender Team'}</span>
                    <span className="collab-pair-arrow" aria-hidden="true">
                      <ArrowRight size={15} />
                    </span>
                    <span>{item.receiverTeam?.name || 'Receiver Team'}</span>
                  </div>

                  <span
                    className={`req-status-badge ${getStatusClass(item.status)}`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="collab-req-meta-grid">
                  <div className="collab-req-meta-item">
                    <span className="collab-req-meta-label">
                      {activeTab === 'received'
                        ? 'Requesting Team Leader'
                        : 'Receiving Team Leader'}
                    </span>
                    <span className="collab-req-meta-val">
                      {activeTab === 'received'
                        ? item.senderTeam?.leader?.name ||
                          item.sender?.name ||
                          'Team Leader'
                        : item.receiverTeam?.leader?.name || 'Team Leader'}
                    </span>
                  </div>

                  <div className="collab-req-meta-item">
                    <span className="collab-req-meta-label">
                      {activeTab === 'received'
                        ? 'Requesting Project'
                        : 'Target Project'}
                    </span>
                    <span className="collab-req-meta-val">
                      {activeTab === 'received'
                        ? item.senderTeam?.project?.title || 'Project'
                        : item.receiverTeam?.project?.title || 'Project'}
                    </span>
                  </div>
                </div>

                {item.message ? (
                  <p className="collab-req-message">{item.message}</p>
                ) : (
                  <p className="collab-req-message">
                    No custom collaboration note provided.
                  </p>
                )}

                <div className="request-card__footer">
                  <span className="request-card__date">
                    <Calendar size={14} aria-hidden="true" />
                    <span>{formatProjectDate(item.createdAt)}</span>
                  </span>

                  <div className="request-card__actions">
                    {activeTab === 'received' && isPending && (
                      <>
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          disabled={isProcessing}
                          onClick={() => handleAction(item._id, 'reject')}
                        >
                          <X size={14} />
                          <span>
                            {processingId === `${item._id}:reject`
                              ? 'Rejecting...'
                              : 'Reject'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          disabled={isProcessing}
                          onClick={() => handleAction(item._id, 'accept')}
                        >
                          <Check size={14} />
                          <span>
                            {processingId === `${item._id}:accept`
                              ? 'Accepting...'
                              : 'Accept'}
                          </span>
                        </button>
                      </>
                    )}

                    {activeTab === 'sent' && isPending && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        disabled={isProcessing}
                        onClick={() => handleAction(item._id, 'cancel')}
                      >
                        <XCircle size={14} />
                        <span>
                          {processingId === `${item._id}:cancel`
                            ? 'Cancelling...'
                            : 'Cancel Request'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
