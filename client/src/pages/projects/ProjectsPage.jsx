import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  FolderKanban,
  Layers,
  Loader2,
  LogIn,
  Plus,
  RefreshCw,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  deleteProject,
  fetchMyProjects,
  fetchProjectById,
  fetchProjects,
  getMyProfile,
} from '../../services/api';
import './Projects.css';

const getStatusBadgeClass = (status) => {
  if (status === 'Completed') return 'project-status--completed';
  if (status === 'In Progress') return 'project-status--progress';
  return 'project-status--planning';
};

const formatDate = (isoString) => {
  if (!isoString) return 'Recently added';
  return new Date(isoString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function ProjectsPage() {
  const location = useLocation();
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [activeTab, setActiveTab] = useState('all');
  const [currentUserId, setCurrentUserId] = useState('');

  const [allProjects, setAllProjects] = useState([]);
  const [myProjects, setMyProjects] = useState([]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    () => location.state?.successMessage || ''
  );

  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedProject, setSelectedProject] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();

    const loadProjects = async () => {
      try {
        const [profileRes, allRes, myRes] = await Promise.all([
          getMyProfile(),
          fetchProjects(controller.signal),
          fetchMyProjects(controller.signal),
        ]);
        setCurrentUserId(profileRes?.profile?.id || '');
        setAllProjects(Array.isArray(allRes?.data) ? allRes.data : []);
        setMyProjects(Array.isArray(myRes?.data) ? myRes.data : []);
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
            'Unable to fetch projects. Please check your connection and try again.'
        );
        setLoading(false);
      }
    };

    loadProjects();
    return () => controller.abort();
  }, [token, refreshTick]);

  const handleRefreshProjects = () => {
    setLoading(true);
    setError('');
    setRefreshTick((prev) => prev + 1);
  };

  const handleViewDetails = async (projectId) => {
    setDetailsLoading(true);
    setError('');
    try {
      const res = await fetchProjectById(projectId);
      setSelectedProject(res.data || null);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message || 'Unable to load project details.'
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleDeleteConfirm = async (projectId) => {
    setDeletingId(projectId);
    setError('');
    setSuccessMsg('');
    try {
      const res = await deleteProject(projectId);
      setConfirmDeleteId('');
      if (selectedProject?._id === projectId) {
        setSelectedProject(null);
      }
      setSuccessMsg(res?.message || 'Project deleted successfully.');
      handleRefreshProjects();
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(err.response?.data?.message || 'Failed to delete project.');
    } finally {
      setDeletingId('');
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
          Sign In to Explore &amp; Publish Projects
        </h1>
        <p className="coming-soon-card__desc">
          Projects require a student JWT so SkillBridge can assign project
          ownership securely and protect edits and deletions.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  const displayedProjects = activeTab === 'my' ? myProjects : allProjects;

  return (
    <div className="projects-page">
      <section className="card projects-header-card">
        <div className="projects-header-top">
          <div className="projects-title-row">
            <div className="stat-card__icon" aria-hidden="true">
              <FolderKanban size={22} />
            </div>
            <div>
              <h1 className="section-title">Projects Showcase</h1>
              <p className="section-subtitle">
                Browse student builds, discover tech stacks, and publish your own
                projects for teammates.
              </p>
            </div>
          </div>

          <Link to="/projects/create" className="btn btn--primary">
            <Plus size={16} />
            <span>Create Project</span>
          </Link>
        </div>

        <div className="projects-tabs" role="tablist" aria-label="Project views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`projects-tab ${
              activeTab === 'all' ? 'projects-tab--active' : ''
            }`}
            onClick={() => setActiveTab('all')}
          >
            <span>All Projects</span>
            <span className="projects-tab__count">{allProjects.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'my'}
            className={`projects-tab ${
              activeTab === 'my' ? 'projects-tab--active' : ''
            }`}
            onClick={() => setActiveTab('my')}
          >
            <span>My Projects</span>
            <span className="projects-tab__count">{myProjects.length}</span>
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
        <section className="card projects-error-card" role="alert">
          <div className="status-banner status-banner--disconnected">
            <AlertCircle size={18} />
            <div>
              <strong>Project Action Error</strong>
              <p>{error}</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleRefreshProjects}
          >
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        </section>
      )}

      {loading && (
        <section className="card projects-state-card" role="status">
          <Loader2 size={28} className="spin" />
          <h2>Loading projects...</h2>
          <p>Fetching project listings from MongoDB.</p>
        </section>
      )}

      {!loading && !error && displayedProjects.length === 0 && (
        <section className="card projects-state-card">
          <div className="stat-card__icon" aria-hidden="true">
            <FolderKanban size={22} />
          </div>
          <h2>
            {activeTab === 'my'
              ? 'You have not created any projects yet'
              : 'No projects published yet'}
          </h2>
          <p>
            {activeTab === 'my'
              ? 'Share your idea, tech stack, and required skills so teammates can collaborate with you.'
              : 'Be the first student to publish a project on SkillBridge.'}
          </p>
          <Link to="/projects/create" className="btn btn--primary">
            <Plus size={16} />
            <span>Create Your First Project</span>
          </Link>
        </section>
      )}

      {!loading && displayedProjects.length > 0 && (
        <div className="projects-grid">
          {displayedProjects.map((project) => {
            const isOwner =
              Boolean(currentUserId) &&
              String(project.owner?._id) === String(currentUserId);
            const isConfirming = confirmDeleteId === project._id;

            return (
              <article key={project._id} className="card project-card">
                <div className="project-card__header">
                  <div>
                    <h2 className="project-card__title">{project.title}</h2>
                    <p className="project-card__category">
                      <Layers size={14} aria-hidden="true" />
                      <span>{project.category}</span>
                    </p>
                  </div>

                  <span
                    className={`project-status-badge ${getStatusBadgeClass(
                      project.status
                    )}`}
                  >
                    {project.status}
                  </span>
                </div>

                <p className="project-card__desc">{project.description}</p>

                <div className="project-card__tag-groups">
                  <div className="project-card__tag-row">
                    <span className="project-card__label">Tech Stack</span>
                    {project.techStack?.length > 0 ? (
                      <div className="project-card__tags">
                        {project.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="project-tag project-tag--tech"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="project-card__muted">
                        Not specified yet
                      </span>
                    )}
                  </div>

                  <div className="project-card__tag-row">
                    <span className="project-card__label">Required Skills</span>
                    {project.requiredSkills?.length > 0 ? (
                      <div className="project-card__tags">
                        {project.requiredSkills.map((skill) => (
                          <span
                            key={skill}
                            className="project-tag project-tag--skill"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="project-card__muted">
                        Open to collaborators
                      </span>
                    )}
                  </div>
                </div>

                <div className="project-card__meta">
                  <span className="project-card__meta-item">
                    <User size={14} aria-hidden="true" />
                    <span>
                      {project.owner?.name || 'SkillBridge Student'}
                      {project.owner?.college ? ` · ${project.owner.college}` : ''}
                    </span>
                  </span>
                  <span className="project-card__meta-item">
                    <Calendar size={14} aria-hidden="true" />
                    <span>{formatDate(project.createdAt)}</span>
                  </span>
                </div>

                {isConfirming && (
                  <div className="project-delete-confirm" role="alert">
                    <span>Delete this project permanently?</span>
                    <div className="project-delete-confirm__btns">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        disabled={deletingId === project._id}
                        onClick={() => setConfirmDeleteId('')}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={deletingId === project._id}
                        onClick={() => handleDeleteConfirm(project._id)}
                      >
                        {deletingId === project._id
                          ? 'Deleting...'
                          : 'Confirm Delete'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="project-card__actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    disabled={detailsLoading}
                    onClick={() => handleViewDetails(project._id)}
                  >
                    <Eye size={14} />
                    <span>View Details</span>
                  </button>

                  {isOwner && (
                    <div className="project-card__owner-actions">
                      <Link
                        to={`/projects/edit/${project._id}`}
                        className="btn btn--secondary btn--sm"
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </Link>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => setConfirmDeleteId(project._id)}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedProject && (
        <div
          className="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="card project-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="project-modal__header">
              <div>
                <span
                  className={`project-status-badge ${getStatusBadgeClass(
                    selectedProject.status
                  )}`}
                >
                  {selectedProject.status}
                </span>
                <h2
                  id="project-modal-title"
                  className="project-card__title"
                  style={{ marginTop: 8 }}
                >
                  {selectedProject.title}
                </h2>
                <p className="project-card__category">
                  <Layers size={14} aria-hidden="true" />
                  <span>{selectedProject.category}</span>
                </p>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
              >
                <X size={18} />
              </button>
            </div>

            <p className="project-modal__full-desc">
              {selectedProject.description}
            </p>

            <div className="project-card__tag-groups">
              <div className="project-card__tag-row">
                <span className="project-card__label">Technology Stack</span>
                <div className="project-card__tags">
                  {selectedProject.techStack?.length > 0 ? (
                    selectedProject.techStack.map((tech) => (
                      <span key={tech} className="project-tag project-tag--tech">
                        {tech}
                      </span>
                    ))
                  ) : (
                    <span className="project-card__muted">None listed</span>
                  )}
                </div>
              </div>

              <div className="project-card__tag-row">
                <span className="project-card__label">Required Skills</span>
                <div className="project-card__tags">
                  {selectedProject.requiredSkills?.length > 0 ? (
                    selectedProject.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="project-tag project-tag--skill"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="project-card__muted">None listed</span>
                  )}
                </div>
              </div>
            </div>

            <div className="project-card__meta">
              <span className="project-card__meta-item">
                <User size={14} aria-hidden="true" />
                <span>
                  Owner: {selectedProject.owner?.name || 'SkillBridge Student'}
                  {selectedProject.owner?.department
                    ? ` (${selectedProject.owner.department})`
                    : ''}
                </span>
              </span>
              <span className="project-card__meta-item">
                <Calendar size={14} aria-hidden="true" />
                <span>Created {formatDate(selectedProject.createdAt)}</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
