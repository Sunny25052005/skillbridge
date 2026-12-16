import {
  AlertCircle,
  ArrowLeft,
  FolderPlus,
  Info,
  Loader2,
  LogIn,
  Save,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  createTeam,
  fetchMyProjects,
} from '../../services/api';
import './CreateTeam.css';
import './Teams.css';

const INITIAL_TEAM_FORM = {
  name: '',
  description: '',
  project: '',
  maxMembers: '4',
};

const validateTeamForm = (form) => {
  const name = form.name.trim();
  const description = form.description.trim();

  if (!name) {
    return 'Team name is required.';
  }
  if (name.length < 3 || name.length > 80) {
    return 'Team name must be between 3 and 80 characters.';
  }
  if (!form.project) {
    return 'Please select one of your projects.';
  }
  if (!description) {
    return 'Team description is required.';
  }
  if (description.length < 10 || description.length > 1000) {
    return 'Team description must be between 10 and 1000 characters.';
  }

  const max = Number(form.maxMembers);
  if (!Number.isInteger(max) || max < 2 || max > 20) {
    return 'Maximum team members must be a whole number between 2 and 20.';
  }

  return '';
};

export default function CreateTeamPage() {
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [myProjects, setMyProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );

  const [formData, setFormData] = useState(INITIAL_TEAM_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadOwnedProjects = async () => {
      try {
        const res = await fetchMyProjects(controller.signal);
        const list = Array.isArray(res?.data) ? res.data : [];
        setMyProjects(list);
        if (list.length > 0) {
          setFormData((prev) => ({
            ...prev,
            project: prev.project || list[0]._id,
          }));
        }
        setError('');
        setLoadingProjects(false);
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
            'Unable to load your projects. Please try again.'
        );
        setLoadingProjects(false);
      }
    };

    loadOwnedProjects();
    return () => controller.abort();
  }, [token]);

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    if (error) setError('');
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const validationError = validateTeamForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        project: formData.project,
        maxMembers: Number(formData.maxMembers),
      };

      const res = await createTeam(payload);
      navigate('/teams', {
        state: {
          successMessage: res?.message || 'Team created successfully!',
        },
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(err.response?.data?.message || 'Failed to create team.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <section className="card teams-auth-card">
        <div className="stat-card__icon" aria-hidden="true">
          <LogIn size={22} />
        </div>
        <span className="badge badge--indigo">Authentication Required</span>
        <h1 className="coming-soon-card__title">Sign In to Create a Team</h1>
        <p className="coming-soon-card__desc">
          You must be signed in as a project owner to create a collaboration
          team.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  if (loadingProjects) {
    return (
      <section className="card teams-state-card" role="status">
        <Loader2 size={28} className="spin" />
        <h2>Loading your projects...</h2>
        <p>Checking projects you own for team creation.</p>
      </section>
    );
  }

  return (
    <div className="create-team-page">
      <section className="card create-team-header">
        <div className="create-team-title-row">
          <div className="stat-card__icon" aria-hidden="true">
            <Users size={22} />
          </div>
          <div>
            <h1 className="section-title">Create Collaboration Team</h1>
            <p className="section-subtitle">
              Launch a team linked to one of your published SkillBridge
              projects.
            </p>
          </div>
        </div>

        <Link to="/teams" className="btn btn--secondary">
          <ArrowLeft size={16} />
          <span>Back to Teams</span>
        </Link>
      </section>

      {error && (
        <div className="status-banner status-banner--disconnected" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>Validation / Request Error</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {myProjects.length === 0 ? (
        <section className="card teams-state-card">
          <div className="stat-card__icon" aria-hidden="true">
            <FolderPlus size={22} />
          </div>
          <h2>Create a project first</h2>
          <p>
            Only project owners can start a team for their project. Publish a
            project first, then come back to create its team.
          </p>
          <Link to="/projects/create" className="btn btn--primary">
            <FolderPlus size={16} />
            <span>Create Project</span>
          </Link>
        </section>
      ) : (
        <form className="create-team-form" onSubmit={handleSubmit} noValidate>
          <section className="card">
            <h2 className="section-title">Team Details</h2>
            <p className="section-subtitle">
              Choose your project, set a team name, and define team capacity.
            </p>

            <div className="create-team-grid">
              <label className="team-field team-field--full">
                <span>Team Name</span>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFieldChange}
                  placeholder="e.g. SkillBridge Core Builders"
                  maxLength={80}
                  required
                />
              </label>

              <label className="team-field">
                <span>Select Your Project</span>
                <select
                  name="project"
                  value={formData.project}
                  onChange={handleFieldChange}
                  required
                >
                  {myProjects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.title} ({project.category})
                    </option>
                  ))}
                </select>
              </label>

              <label className="team-field">
                <span>Maximum Team Members (2–20)</span>
                <input
                  type="number"
                  name="maxMembers"
                  value={formData.maxMembers}
                  onChange={handleFieldChange}
                  min={2}
                  max={20}
                  required
                />
              </label>

              <label className="team-field team-field--full">
                <div className="team-field__label-row">
                  <span>Team Description</span>
                  <span className="team-field__counter">
                    {formData.description.length}/1000
                  </span>
                </div>
                <textarea
                  name="description"
                  rows={4}
                  value={formData.description}
                  onChange={handleFieldChange}
                  placeholder="Introduce your team goals, working style, and the roles you need..."
                  maxLength={1000}
                  required
                />
              </label>
            </div>
          </section>

          <div className="create-team-note">
            <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              As the project owner, the server automatically assigns you as the{' '}
              <strong>team leader</strong> and adds you as the{' '}
              <strong>first team member</strong>.
            </span>
          </div>

          <section className="card create-team-actions">
            <Link to="/teams" className="btn btn--secondary">
              Cancel
            </Link>

            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Creating Team...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Create Team</span>
                </>
              )}
            </button>
          </section>
        </form>
      )}
    </div>
  );
}
