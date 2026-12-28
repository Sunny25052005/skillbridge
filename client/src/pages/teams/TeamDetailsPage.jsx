import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Crown,
  Edit3,
  FolderKanban,
  Inbox,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TeamMembers from '../../components/teams/TeamMembers';
import {
  TOKEN_STORAGE_KEY,
  fetchTeamMembers,
  getMyProfile,
  leaveTeam,
  removeTeamMember,
  updateTeamInfo,
} from '../../services/api';
import { formatProjectDate } from '../projects/projectUtils';
import './CreateTeam.css';
import './TeamDetails.css';
import './Teams.css';

const getTeamStatusClass = (status) => {
  if (status === 'Full') return 'team-status--full';
  if (status === 'Closed') return 'team-status--closed';
  return 'team-status--open';
};

export default function TeamDetailsPage() {
  const { teamId } = useParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [team, setTeam] = useState(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // Leader Edit Team state
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    maxMembers: '4',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Remove / Leave confirmation state
  const [removingUserId, setRemovingUserId] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadTeamDetails = async () => {
      try {
        const [profileRes, teamRes] = await Promise.all([
          getMyProfile(controller.signal),
          fetchTeamMembers(teamId, controller.signal),
        ]);
        if (controller.signal.aborted) return;

        const loadedTeam = teamRes?.data || null;
        setCurrentUserId(profileRes?.profile?.id || '');
        setTeam(loadedTeam);
        if (loadedTeam) {
          setEditForm({
            name: loadedTeam.name || '',
            description: loadedTeam.description || '',
            maxMembers: String(loadedTeam.maxMembers ?? 4),
          });
        }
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
            'Unable to load team details and members.'
        );
        setLoading(false);
      }
    };

    loadTeamDetails();
    return () => controller.abort();
  }, [token, teamId, refreshTick]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRefreshTick((prev) => prev + 1);
  };

  const handleRemoveMember = async (targetUserId) => {
    setRemovingUserId(targetUserId);
    setError('');
    setSuccessMsg('');

    try {
      const res = await removeTeamMember(teamId, targetUserId);
      setSuccessMsg(res?.message || 'Member removed from team successfully.');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(err.response?.data?.message || 'Failed to remove team member.');
    } finally {
      setRemovingUserId('');
    }
  };

  const handleLeaveTeam = async () => {
    setLeaving(true);
    setError('');
    try {
      const res = await leaveTeam(teamId);
      navigate('/teams', {
        state: {
          successMessage: res?.message || 'You have left the team successfully.',
        },
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(err.response?.data?.message || 'Failed to leave team.');
      setLeaving(false);
      setConfirmLeave(false);
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedName = editForm.name.trim();
    const trimmedDesc = editForm.description.trim();
    const parsedMax = Number(editForm.maxMembers);
    const currentMemberCount = team?.members?.length || 1;

    if (!trimmedName || trimmedName.length < 3 || trimmedName.length > 80) {
      setError('Team name must be between 3 and 80 characters.');
      return;
    }
    if (!trimmedDesc || trimmedDesc.length < 10 || trimmedDesc.length > 1000) {
      setError('Team description must be between 10 and 1000 characters.');
      return;
    }
    if (!Number.isInteger(parsedMax) || parsedMax < 2 || parsedMax > 20) {
      setError('Maximum team members must be a whole number between 2 and 20.');
      return;
    }
    if (parsedMax < currentMemberCount) {
      setError(
        `Maximum team size (${parsedMax}) cannot be lower than current member count (${currentMemberCount}).`
      );
      return;
    }

    setSavingEdit(true);
    try {
      const res = await updateTeamInfo(teamId, {
        name: trimmedName,
        description: trimmedDesc,
        maxMembers: parsedMax,
      });
      setIsEditing(false);
      setSuccessMsg(res?.message || 'Team information updated successfully.');
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message || 'Failed to update team information.'
      );
    } finally {
      setSavingEdit(false);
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
          Sign In to View Team Members
        </h1>
        <p className="coming-soon-card__desc">
          Student authentication is required to view team details and member
          profiles.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="card teams-state-card" role="status">
        <Loader2 size={28} className="spin" />
        <h2>Loading team details...</h2>
        <p>Fetching team info, project link, and member profiles.</p>
      </section>
    );
  }

  if (!team && error) {
    return (
      <div className="team-details-page">
        <section className="card teams-error-card" role="alert">
          <div className="status-banner status-banner--disconnected">
            <AlertCircle size={18} />
            <div>
              <strong>Could not load team</strong>
              <p>{error}</p>
            </div>
          </div>

          <div className="team-details-actions">
            <Link to="/teams" className="btn btn--secondary">
              <ArrowLeft size={15} />
              <span>Back to Teams</span>
            </Link>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleRetry}
            >
              <RefreshCw size={15} />
              <span>Retry</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!team) {
    return null;
  }

  const leaderId = team.leader?._id || team.leader;
  const members = Array.isArray(team.members) ? team.members : [];
  const memberCount = members.length;
  const isLeader =
    Boolean(currentUserId) && String(leaderId) === String(currentUserId);
  const isMember =
    Boolean(currentUserId) &&
    members.some((m) => String(m._id || m) === String(currentUserId));
  const canLeave = isMember && !isLeader;

  return (
    <div className="team-details-page">
      <section className="card team-details-topbar">
        <Link to="/teams" className="btn btn--secondary">
          <ArrowLeft size={16} />
          <span>Back to Teams</span>
        </Link>

        <div className="team-details-actions">
          {isLeader && (
            <>
              <Link
                to={`/teams/${team._id}/requests`}
                className="btn btn--secondary"
              >
                <Inbox size={16} />
                <span>Manage Requests</span>
              </Link>

              {!isEditing && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    setError('');
                    setSuccessMsg('');
                    setEditForm({
                      name: team.name || '',
                      description: team.description || '',
                      maxMembers: String(team.maxMembers ?? 4),
                    });
                    setIsEditing(true);
                  }}
                >
                  <Edit3 size={16} />
                  <span>Edit Team</span>
                </button>
              )}
            </>
          )}

          {canLeave && !confirmLeave && (
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                setError('');
                setConfirmLeave(true);
              }}
            >
              <LogOut size={16} />
              <span>Leave Team</span>
            </button>
          )}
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
        <div className="status-banner status-banner--disconnected" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>Team Action Error</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {confirmLeave && canLeave && (
        <section className="team-leave-confirm" role="alert">
          <span>
            Are you sure you want to leave &ldquo;{team.name}&rdquo;?
          </span>
          <div className="team-details-actions">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={leaving}
              onClick={() => setConfirmLeave(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger btn--sm"
              disabled={leaving}
              onClick={handleLeaveTeam}
            >
              {leaving ? 'Leaving...' : 'Confirm Leave'}
            </button>
          </div>
        </section>
      )}

      {isEditing && isLeader && (
        <form
          className="card team-edit-card"
          onSubmit={handleSaveEdit}
          noValidate
        >
          <div className="team-details-topbar">
            <div>
              <h2 className="section-title">Edit Team Information</h2>
              <p className="section-subtitle">
                Update team name, description, or capacity (at least{' '}
                {Math.max(2, memberCount)} members).
              </p>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setIsEditing(false)}
              aria-label="Cancel team editing"
            >
              <X size={18} />
            </button>
          </div>

          <div className="team-edit-grid">
            <label className="team-field">
              <span>Team Name</span>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, name: e.target.value }))
                }
                maxLength={80}
                required
              />
            </label>

            <label className="team-field">
              <span>Maximum Team Capacity</span>
              <input
                type="number"
                value={editForm.maxMembers}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    maxMembers: e.target.value,
                  }))
                }
                min={Math.max(2, memberCount)}
                max={20}
                required
              />
            </label>

            <label className="team-field team-field--full">
              <div className="team-field__label-row">
                <span>Team Description</span>
                <span className="team-field__counter">
                  {editForm.description.length}/1000
                </span>
              </div>
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                maxLength={1000}
                required
              />
            </label>
          </div>

          <div className="create-team-actions">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={savingEdit}
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn--primary"
              disabled={savingEdit}
            >
              <Save size={16} />
              <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}

      <section className="card team-details-overview">
        <div className="team-details-overview__top">
          <div>
            <h1 className="team-details-title">{team.name}</h1>
            {team.project?._id ? (
              <Link
                to={`/projects/${team.project._id}`}
                className="team-card__project-link"
              >
                <FolderKanban size={15} aria-hidden="true" />
                <span>
                  Project: {team.project.title} ({team.project.category})
                </span>
              </Link>
            ) : (
              <span className="team-card__project-link">
                <FolderKanban size={15} aria-hidden="true" />
                <span>Project linked</span>
              </span>
            )}
          </div>

          <div className="team-details-badges">
            <span
              className={`team-status-badge ${getTeamStatusClass(team.status)}`}
            >
              {team.status}
            </span>
            {isLeader && (
              <span className="badge badge--indigo">
                <Crown size={12} style={{ marginRight: 5 }} aria-hidden="true" />
                Team Leader
              </span>
            )}
          </div>
        </div>

        <p className="team-details-description">{team.description}</p>

        <div className="team-details-stats">
          <div className="team-stat-tile">
            <span className="team-stat-tile__label">Team Leader</span>
            <span className="team-stat-tile__value">
              {team.leader?.name || 'SkillBridge Student'}
            </span>
          </div>
          <div className="team-stat-tile">
            <span className="team-stat-tile__label">Total Members</span>
            <span className="team-stat-tile__value">{memberCount}</span>
          </div>
          <div className="team-stat-tile">
            <span className="team-stat-tile__label">Maximum Capacity</span>
            <span className="team-stat-tile__value">
              {team.maxMembers} Members
            </span>
          </div>
          <div className="team-stat-tile">
            <span className="team-stat-tile__label">Created Date</span>
            <span className="team-stat-tile__value">
              {formatProjectDate(team.createdAt)}
            </span>
          </div>
        </div>
      </section>

      <TeamMembers
        members={members}
        leaderId={leaderId}
        currentUserId={currentUserId}
        isLeader={isLeader}
        maxMembers={team.maxMembers}
        removingUserId={removingUserId}
        onRemoveMember={handleRemoveMember}
      />
    </div>
  );
}
