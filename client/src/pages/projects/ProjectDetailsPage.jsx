import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Edit3,
  ExternalLink,
  GraduationCap,
  Layers,
  Loader2,
  LogIn,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  deleteProject,
  fetchProjectById,
  getMyProfile,
} from '../../services/api';
import {
  formatProjectDate,
  getOwnerInitials,
  getStatusBadgeClass,
} from './projectUtils';
import './Projects.css';
import './ProjectDetails.css';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [project, setProject] = useState(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadDetails = async () => {
      try {
        const [profileRes, projectRes] = await Promise.all([
          getMyProfile(),
          fetchProjectById(id, controller.signal),
        ]);
        setCurrentUserId(profileRes?.profile?.id || '');
        setProject(projectRes?.data || null);
        setImgFailed(false);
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
            'Unable to load project details. Please verify the project link.'
        );
        setLoading(false);
      }
    };

    loadDetails();
    return () => controller.abort();
  }, [token, id, retryTick]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRetryTick((prev) => prev + 1);
  };

  const handleDeleteProject = async () => {
    setDeleting(true);
    setError('');
    try {
      const res = await deleteProject(project._id);
      navigate('/projects', {
        state: {
          successMessage: res?.message || 'Project deleted successfully.',
        },
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(err.response?.data?.message || 'Failed to delete project.');
      setDeleting(false);
    }
  };

  if (!token) {
    return (
      <section className="card projects-auth-card">
        <div className="stat-card__icon" aria-hidden="true">
          <LogIn size={22} />
        </div>
        <span className="badge badge--indigo">Authentication Required</span>
        <h1 className="coming-soon-card__title">
          Sign In to View Project Details
        </h1>
        <p className="coming-soon-card__desc">
          Student authentication is required to inspect full project details and
          owner profiles.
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
      <section className="card projects-state-card" role="status">
        <Loader2 size={28} className="spin" />
        <h2>Loading project details...</h2>
        <p>Fetching project information from MongoDB.</p>
      </section>
    );
  }

  if (error || !project) {
    return (
      <div className="project-details-page">
        <section className="card projects-error-card" role="alert">
          <div className="status-banner status-banner--disconnected">
            <AlertCircle size={18} />
            <div>
              <strong>Could not load project</strong>
              <p>{error || 'Project not found.'}</p>
            </div>
          </div>

          <div className="project-details-error-actions">
            <Link to="/projects" className="btn btn--secondary">
              <ArrowLeft size={15} />
              <span>Back to Projects</span>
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

  const isOwner =
    Boolean(currentUserId) &&
    String(project.owner?._id) === String(currentUserId);
  const owner = project.owner || {};

  return (
    <div className="project-details-page">
      <section className="card project-details-topbar">
        <Link to="/projects" className="btn btn--secondary">
          <ArrowLeft size={16} />
          <span>Back to Projects</span>
        </Link>

        {isOwner && (
          <div className="project-details-owner-actions">
            <Link
              to={`/projects/edit/${project._id}`}
              className="btn btn--primary"
            >
              <Edit3 size={16} />
              <span>Edit Project</span>
            </Link>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={16} />
              <span>Delete Project</span>
            </button>
          </div>
        )}
      </section>

      {confirmDelete && isOwner && (
        <section className="card project-delete-confirm" role="alert">
          <span>
            Are you sure you want to permanently delete &ldquo;{project.title}
            &rdquo;?
          </span>
          <div className="project-delete-confirm__btns">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger btn--sm"
              disabled={deleting}
              onClick={handleDeleteProject}
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </div>
        </section>
      )}

      <div className="project-details-layout">
        <article className="card project-details-main">
          <div className="project-details-header">
            <div className="project-details-badges">
              <span
                className={`project-status-badge ${getStatusBadgeClass(
                  project.status
                )}`}
              >
                {project.status}
              </span>
              <span className="badge badge--indigo">
                <Layers size={12} style={{ marginRight: 5 }} aria-hidden="true" />
                {project.category}
              </span>
            </div>

            <h1 className="project-details-title">{project.title}</h1>

            <div className="project-details-dates">
              <span className="project-details-date-item">
                <Calendar size={14} aria-hidden="true" />
                <span>Created {formatProjectDate(project.createdAt)}</span>
              </span>
              {project.updatedAt && (
                <span className="project-details-date-item">
                  <Clock size={14} aria-hidden="true" />
                  <span>Updated {formatProjectDate(project.updatedAt)}</span>
                </span>
              )}
            </div>
          </div>

          <div className="project-details-section">
            <h2>Project Description</h2>
            <p className="project-details-description">{project.description}</p>
          </div>

          <div className="project-details-section">
            <h2>Technology Stack</h2>
            {project.techStack?.length > 0 ? (
              <div className="project-card__tags">
                {project.techStack.map((tech) => (
                  <span key={tech} className="project-tag project-tag--tech">
                    {tech}
                  </span>
                ))}
              </div>
            ) : (
              <span className="project-card__muted">
                No technologies listed yet.
              </span>
            )}
          </div>

          <div className="project-details-section">
            <h2>Required Skills</h2>
            {project.requiredSkills?.length > 0 ? (
              <div className="project-card__tags">
                {project.requiredSkills.map((skill) => (
                  <span key={skill} className="project-tag project-tag--skill">
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <span className="project-card__muted">
                Open to collaborators across disciplines.
              </span>
            )}
          </div>
        </article>

        <aside className="card project-details-owner-card">
          <div className="project-details-badges">
            <span className="badge badge--neutral">Project Owner</span>
            {isOwner && <span className="badge badge--indigo">You</span>}
          </div>

          <div className="project-owner-identity">
            {owner.profileImage && !imgFailed ? (
              <img
                src={owner.profileImage}
                alt={`${owner.name || 'Owner'} avatar`}
                className="project-owner-avatar-img"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="project-owner-avatar" aria-hidden="true">
                {getOwnerInitials(owner.name)}
              </div>
            )}

            <div>
              <h2 className="project-owner-name">
                {owner.name || 'SkillBridge Student'}
              </h2>
              <p className="project-owner-sub">
                {owner.college || 'College not specified'}
              </p>
            </div>
          </div>

          {owner.bio && <p className="project-owner-bio">{owner.bio}</p>}

          <div className="project-owner-meta">
            <span className="project-owner-meta-item">
              <GraduationCap size={15} aria-hidden="true" />
              <span>{owner.department || 'Department not specified'}</span>
            </span>
            {owner.graduationYear && (
              <span className="project-owner-meta-item">
                <Calendar size={15} aria-hidden="true" />
                <span>Class of {owner.graduationYear}</span>
              </span>
            )}
            {owner.experienceLevel && (
              <span className="project-owner-meta-item">
                <Briefcase size={15} aria-hidden="true" />
                <span>Experience: {owner.experienceLevel}</span>
              </span>
            )}
            {owner.availability && (
              <span className="project-owner-meta-item">
                <Building2 size={15} aria-hidden="true" />
                <span>Availability: {owner.availability}</span>
              </span>
            )}
          </div>

          {owner.skills?.length > 0 && (
            <div className="project-details-section">
              <h2>Owner Skills</h2>
              <div className="project-card__tags">
                {owner.skills.slice(0, 8).map((skill) => (
                  <span key={skill} className="project-tag project-tag--tech">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(owner.github || owner.linkedin) && (
            <div className="project-owner-links">
              {owner.github && (
                <a
                  href={owner.github}
                  target="_blank"
                  rel="noreferrer"
                  className="project-owner-link"
                >
                  <span>GitHub</span>
                  <ExternalLink size={13} />
                </a>
              )}
              {owner.linkedin && (
                <a
                  href={owner.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="project-owner-link"
                >
                  <span>LinkedIn</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
