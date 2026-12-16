import {
  AlertCircle,
  ArrowLeft,
  FolderPlus,
  Loader2,
  LogIn,
  Save,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  TOKEN_STORAGE_KEY,
  createProject,
  fetchProjectById,
  updateProject,
} from '../../services/api';
import TagEditor from '../profile/TagEditor';
import './CreateProject.css';

const CATEGORY_SUGGESTIONS = [
  'Web Application',
  'AI & Machine Learning',
  'Mobile App',
  'Developer Tools',
  'Cloud & DevOps',
  'Open Source',
];

const TECH_SUGGESTIONS = [
  'React.js',
  'Node.js',
  'Express.js',
  'MongoDB',
  'Python',
  'TypeScript',
  'Tailwind CSS',
  'Docker',
];

const SKILL_SUGGESTIONS = [
  'Frontend Development',
  'Backend APIs',
  'UI/UX Design',
  'Database Design',
  'Machine Learning',
  'Testing & QA',
];

const INITIAL_PROJECT_FORM = {
  title: '',
  description: '',
  category: '',
  status: 'Planning',
  techStack: [],
  requiredSkills: [],
};

const validateProjectForm = (form) => {
  const title = form.title.trim();
  const description = form.description.trim();
  const category = form.category.trim();

  if (!title) {
    return 'Project title is required.';
  }
  if (title.length < 3 || title.length > 100) {
    return 'Project title must be between 3 and 100 characters.';
  }
  if (!description) {
    return 'Project description is required.';
  }
  if (description.length < 10 || description.length > 2000) {
    return 'Project description must be between 10 and 2000 characters.';
  }
  if (!category) {
    return 'Project category is required.';
  }
  if (category.length > 60) {
    return 'Project category cannot exceed 60 characters.';
  }
  return '';
};

export default function CreateProjectPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [formData, setFormData] = useState(INITIAL_PROJECT_FORM);
  const [loadingProject, setLoadingProject] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY) && isEditMode)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !isEditMode) {
      return undefined;
    }

    const controller = new AbortController();

    const loadProject = async () => {
      try {
        const res = await fetchProjectById(id, controller.signal);
        const project = res?.data;
        if (project) {
          setFormData({
            title: project.title || '',
            description: project.description || '',
            category: project.category || '',
            status: project.status || 'Planning',
            techStack: Array.isArray(project.techStack) ? project.techStack : [],
            requiredSkills: Array.isArray(project.requiredSkills)
              ? project.requiredSkills
              : [],
          });
        }
        setError('');
      } catch (err) {
        if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') {
          return;
        }
        if (err.response?.status === 401) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken('');
        }
        setError(
          err.response?.data?.message || 'Unable to load project for editing.'
        );
      } finally {
        setLoadingProject(false);
      }
    };

    loadProject();
    return () => controller.abort();
  }, [token, id, isEditMode]);

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    if (error) setError('');
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const validationError = validateProjectForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category.trim(),
        status: formData.status,
        techStack: formData.techStack,
        requiredSkills: formData.requiredSkills,
      };

      const res = isEditMode
        ? await updateProject(id, payload)
        : await createProject(payload);

      navigate('/projects', {
        state: {
          successMessage:
            res?.message ||
            (isEditMode
              ? 'Project updated successfully!'
              : 'Project created successfully!'),
        },
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
      }
      setError(
        err.response?.data?.message ||
          (isEditMode ? 'Failed to update project.' : 'Failed to create project.')
      );
    } finally {
      setSubmitting(false);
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
          Sign In to Publish a Project
        </h1>
        <p className="coming-soon-card__desc">
          You must be signed in as a student so SkillBridge can assign you as the
          project owner.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  if (loadingProject) {
    return (
      <section className="card projects-state-card" role="status">
        <Loader2 size={28} className="spin" />
        <h2>Loading project details...</h2>
        <p>Preparing your project editor.</p>
      </section>
    );
  }

  return (
    <div className="create-project-page">
      <section className="card create-project-header">
        <div className="create-project-title-row">
          <div className="stat-card__icon" aria-hidden="true">
            <FolderPlus size={22} />
          </div>
          <div>
            <h1 className="section-title">
              {isEditMode ? 'Edit Project' : 'Create New Project'}
            </h1>
            <p className="section-subtitle">
              {isEditMode
                ? 'Update your project details, status, tech stack, or required skills.'
                : 'Publish your project idea so SkillBridge students can explore and collaborate.'}
            </p>
          </div>
        </div>

        <Link to="/projects" className="btn btn--secondary">
          <ArrowLeft size={16} />
          <span>Back to Projects</span>
        </Link>
      </section>

      {error && (
        <div
          className="status-banner status-banner--disconnected"
          role="alert"
        >
          <AlertCircle size={18} />
          <div>
            <strong>Validation / Request Error</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      <form className="create-project-form" onSubmit={handleSubmit} noValidate>
        <section className="card">
          <h2 className="section-title">Project Overview</h2>
          <p className="section-subtitle">
            Provide a clear title, category, status, and description.
          </p>

          <div className="create-project-grid" style={{ marginTop: 16 }}>
            <label className="project-field project-field--full">
              <span>Project Title</span>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleFieldChange}
                placeholder="e.g. Campus Hackathon Matcher"
                maxLength={100}
                required
              />
            </label>

            <div className="project-field">
              <label htmlFor="project-category">Category</label>
              <input
                id="project-category"
                type="text"
                name="category"
                value={formData.category}
                onChange={handleFieldChange}
                placeholder="e.g. Web Application"
                maxLength={60}
                required
              />
              <div className="category-pills">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`category-pill ${
                      formData.category === cat ? 'category-pill--active' : ''
                    }`}
                    onClick={() => {
                      if (error) setError('');
                      setFormData((prev) => ({ ...prev, category: cat }));
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <label className="project-field">
              <span>Project Status</span>
              <select
                name="status"
                value={formData.status}
                onChange={handleFieldChange}
              >
                <option value="Planning">Planning</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>

            <label className="project-field project-field--full">
              <div className="project-field__label-row">
                <span>Project Description</span>
                <span className="project-field__counter">
                  {formData.description.length}/2000
                </span>
              </div>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleFieldChange}
                placeholder="Describe what your project solves, key features, and who you want to collaborate with..."
                maxLength={2000}
                required
              />
            </label>
          </div>
        </section>

        <section className="card">
          <TagEditor
            title="Technology Stack"
            description="Add frameworks, languages, and databases used in this build."
            items={formData.techStack}
            onChange={(nextTech) =>
              setFormData((prev) => ({ ...prev, techStack: nextTech }))
            }
            suggestions={TECH_SUGGESTIONS}
            placeholder="e.g. React.js, Node.js, MongoDB"
            emptyMessage="No technologies added yet. Add tools below or pick from suggestions."
            variant="indigo"
          />
        </section>

        <section className="card">
          <TagEditor
            title="Required Skills"
            description="List the skills or collaborator roles you are looking for."
            items={formData.requiredSkills}
            onChange={(nextSkills) =>
              setFormData((prev) => ({ ...prev, requiredSkills: nextSkills }))
            }
            suggestions={SKILL_SUGGESTIONS}
            placeholder="e.g. Frontend Development, UI/UX Design"
            emptyMessage="No required skills listed yet."
            variant="violet"
          />
        </section>

        <section className="card create-project-actions">
          <Link to="/projects" className="btn btn--secondary">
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
                <span>{isEditMode ? 'Saving...' : 'Publishing...'}</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>{isEditMode ? 'Save Changes' : 'Publish Project'}</span>
              </>
            )}
          </button>
        </section>
      </form>
    </div>
  );
}
