import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Compass,
  Edit3,
  ExternalLink,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Save,
  UserCircle,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  getMyProfile,
  loginStudent,
  registerStudent,
  updateMyProfile,
} from '../../services/api';
import './Profile.css';
import TagEditor from './TagEditor';

const SKILL_SUGGESTIONS = [
  'C++',
  'Java',
  'Python',
  'JavaScript',
  'React.js',
  'Node.js',
  'Express.js',
  'MongoDB',
  'MySQL',
];

const INTEREST_SUGGESTIONS = [
  'Web Development',
  'App Development',
  'Competitive Programming',
  'Artificial Intelligence',
  'Cloud Computing',
  'Open Source',
  'Software Engineering',
];

const INITIAL_FORM = {
  name: '',
  college: '',
  department: '',
  graduationYear: '',
  bio: '',
  skills: [],
  interests: [],
  experienceLevel: '',
  availability: '',
  github: '',
  linkedin: '',
};

const mapProfileToForm = (profile) => ({
  name: profile?.name || '',
  college: profile?.college || '',
  department: profile?.department || '',
  graduationYear:
    profile?.graduationYear !== null && profile?.graduationYear !== undefined
      ? String(profile.graduationYear)
      : '',
  bio: profile?.bio || '',
  skills: Array.isArray(profile?.skills) ? [...profile.skills] : [],
  interests: Array.isArray(profile?.interests) ? [...profile.interests] : [],
  experienceLevel: profile?.experienceLevel || '',
  availability: profile?.availability || '',
  github: profile?.github || '',
  linkedin: profile?.linkedin || '',
});

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const validateProfileForm = (form) => {
  if (!form.name.trim()) {
    return 'Full name cannot be empty.';
  }
  if (form.name.trim().length < 2) {
    return 'Full name must be at least 2 characters long.';
  }
  if (form.college.length > 0 && !form.college.trim()) {
    return 'College cannot contain only whitespace.';
  }
  if (form.department.length > 0 && !form.department.trim()) {
    return 'Department cannot contain only whitespace.';
  }
  if (form.graduationYear.trim()) {
    const year = Number(form.graduationYear);
    if (!Number.isInteger(year) || year < 2000 || year > 2040) {
      return 'Graduation year must be a whole year between 2000 and 2040.';
    }
  }
  if (form.bio.trim().length > 500) {
    return 'Bio cannot exceed 500 characters.';
  }
  if (form.github.trim() && !isValidHttpUrl(form.github.trim())) {
    return 'GitHub URL must start with http:// or https://.';
  }
  if (form.linkedin.trim() && !isValidHttpUrl(form.linkedin.trim())) {
    return 'LinkedIn URL must start with http:// or https://.';
  }
  return '';
};

export default function ProfilePage() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [authSubmitting, setAuthSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let isCancelled = false;

    const fetchProfile = async () => {
      try {
        const data = await getMyProfile();
        if (!isCancelled) {
          setProfile(data.profile);
          setFormData(mapProfileToForm(data.profile));
          setLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          if (err.response?.status === 401) {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            setToken('');
          }
          setError(
            err.response?.data?.message || 'Unable to load your profile.'
          );
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isCancelled = true;
    };
  }, [token]);

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMsg('');
    setAuthSubmitting(true);

    try {
      if (authMode === 'register') {
        await registerStudent({
          name: authForm.name,
          email: authForm.email,
          password: authForm.password,
        });
      }

      const loginRes = await loginStudent({
        email: authForm.email,
        password: authForm.password,
      });

      localStorage.setItem(TOKEN_STORAGE_KEY, loginRes.token);
      setAuthForm({ name: '', email: '', password: '' });
      setLoading(true);
      setToken(loginRes.token);
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setProfile(null);
    setFormData(INITIAL_FORM);
    setIsEditing(false);
    setError('');
    setSuccessMsg('');
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMsg('');

    const validationError = validateProfileForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: formData.name.trim(),
        college: formData.college.trim(),
        department: formData.department.trim(),
        graduationYear: formData.graduationYear.trim()
          ? Number(formData.graduationYear)
          : null,
        bio: formData.bio.trim(),
        skills: formData.skills,
        interests: formData.interests,
        experienceLevel: formData.experienceLevel.trim(),
        availability: formData.availability.trim(),
        github: formData.github.trim(),
        linkedin: formData.linkedin.trim(),
      };

      const data = await updateMyProfile(payload);
      setProfile(data.profile);
      setFormData(mapProfileToForm(data.profile));
      setIsEditing(false);
      setSuccessMsg(data.message || 'Profile updated successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!token) {
    return (
      <section className="card profile-auth-card">
        <div className="profile-auth-card__header">
          <div className="stat-card__icon" aria-hidden="true">
            <LogIn size={20} />
          </div>
          <div>
            <h1 className="section-title">
              {authMode === 'login'
                ? 'Sign In to View Your Profile'
                : 'Create a Student Account'}
            </h1>
            <p className="section-subtitle">
              Your profile uses JWT authentication via{' '}
              <code>GET /api/profile/me</code> and{' '}
              <code>PUT /api/profile/me</code>.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="status-banner status-banner--disconnected profile-alert"
            role="alert"
          >
            <AlertCircle size={18} />
            <div>
              <strong>Action Failed</strong>
              <p>{error}</p>
            </div>
          </div>
        )}

        <form className="profile-form" onSubmit={handleAuthSubmit}>
          {authMode === 'register' && (
            <label className="profile-field">
              <span>Full Name</span>
              <input
                type="text"
                name="name"
                value={authForm.name}
                onChange={(e) =>
                  setAuthForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Test Student"
                required
              />
            </label>
          )}

          <label className="profile-field">
            <span>Email Address</span>
            <input
              type="email"
              name="email"
              value={authForm.email}
              onChange={(e) =>
                setAuthForm((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="student@example.com"
              required
            />
          </label>

          <label className="profile-field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={authForm.password}
              onChange={(e) =>
                setAuthForm((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder="Minimum 6 characters"
              required
              minLength={6}
            />
          </label>

          <div className="profile-actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={authSubmitting}
            >
              {authSubmitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Please wait...</span>
                </>
              ) : (
                <span>
                  {authMode === 'login' ? 'Sign In' : 'Register & Sign In'}
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                setError('');
                setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
              }}
            >
              {authMode === 'login'
                ? 'Need an account? Register'
                : 'Already registered? Sign In'}
            </button>
          </div>
        </form>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="card profile-loading">
        <Loader2 size={24} className="spin" />
        <p>Loading your student profile...</p>
      </section>
    );
  }

  return (
    <div className="profile-page">
      <section className="card profile-header-card">
        <div className="profile-header">
          <div className="profile-identity">
            <div className="profile-avatar" aria-hidden="true">
              <UserCircle size={32} />
            </div>
            <div>
              <div className="profile-name-row">
                <h1 className="profile-name">{profile?.name}</h1>
                <span className="badge badge--indigo">
                  {profile?.role || 'student'}
                </span>
              </div>
              <p className="profile-email">
                <Mail size={14} />
                <span>{profile?.email}</span>
              </p>
            </div>
          </div>

          <div className="profile-header__buttons">
            {!isEditing && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setSuccessMsg('');
                  setError('');
                  setFormData(mapProfileToForm(profile));
                  setIsEditing(true);
                }}
              >
                <Edit3 size={16} />
                <span>Edit Profile &amp; Skills</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            className="status-banner status-banner--disconnected profile-alert"
            role="alert"
          >
            <AlertCircle size={18} />
            <div>
              <strong>Validation / Request Error</strong>
              <p>{error}</p>
            </div>
          </div>
        )}

        {successMsg && (
          <div
            className="status-banner status-banner--connected profile-alert"
            role="status"
          >
            <CheckCircle2 size={18} />
            <div>
              <strong>Saved</strong>
              <p>{successMsg}</p>
            </div>
          </div>
        )}
      </section>

      {isEditing ? (
        <form
          className="profile-edit-stack"
          onSubmit={handleSaveProfile}
          noValidate
        >
          <section className="card">
            <h2 className="section-title">Edit Student Details</h2>
            <p className="section-subtitle">
              Updates are saved via <code>PUT /api/profile/me</code> using your
              authenticated JWT.
            </p>

            <div className="profile-form profile-form--grid">
              <label className="profile-field">
                <span>Full Name</span>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  maxLength={60}
                />
              </label>

              <label className="profile-field">
                <div className="profile-field__label-row">
                  <span>Email Address</span>
                  <span className="profile-field__hint">Read-only</span>
                </div>
                <input
                  type="email"
                  value={profile?.email || ''}
                  readOnly
                  disabled
                  className="profile-input--readonly"
                />
              </label>

              <label className="profile-field">
                <span>College / University</span>
                <input
                  type="text"
                  name="college"
                  value={formData.college}
                  onChange={handleFormChange}
                  placeholder="e.g. NIT Delhi"
                />
              </label>

              <label className="profile-field">
                <span>Department / Major</span>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleFormChange}
                  placeholder="e.g. Computer Science"
                />
              </label>

              <label className="profile-field">
                <span>Graduation Year</span>
                <input
                  type="number"
                  name="graduationYear"
                  value={formData.graduationYear}
                  onChange={handleFormChange}
                  placeholder="e.g. 2027"
                  min={2000}
                  max={2040}
                />
              </label>

              <label className="profile-field">
                <span>Experience Level</span>
                <input
                  type="text"
                  name="experienceLevel"
                  value={formData.experienceLevel}
                  onChange={handleFormChange}
                  placeholder="e.g. Beginner, Intermediate"
                />
              </label>

              <label className="profile-field">
                <span>Availability</span>
                <input
                  type="text"
                  name="availability"
                  value={formData.availability}
                  onChange={handleFormChange}
                  placeholder="e.g. Weekends & Hackathons"
                />
              </label>

              <label className="profile-field profile-field--full">
                <div className="profile-field__label-row">
                  <span>Short Bio</span>
                  <span className="profile-field__counter">
                    {formData.bio.length}/500
                  </span>
                </div>
                <textarea
                  name="bio"
                  rows={3}
                  value={formData.bio}
                  onChange={handleFormChange}
                  placeholder="Tell potential teammates what you build and enjoy..."
                  maxLength={500}
                />
              </label>

              <label className="profile-field">
                <span>GitHub URL</span>
                <input
                  type="url"
                  name="github"
                  value={formData.github}
                  onChange={handleFormChange}
                  placeholder="https://github.com/username"
                />
              </label>

              <label className="profile-field">
                <span>LinkedIn URL</span>
                <input
                  type="url"
                  name="linkedin"
                  value={formData.linkedin}
                  onChange={handleFormChange}
                  placeholder="https://linkedin.com/in/username"
                />
              </label>
            </div>
          </section>

          <div className="grid profile-details-grid">
            <section className="card">
              <TagEditor
                title="Technical Skills"
                description="Add programming languages, frameworks, and tools you build with."
                items={formData.skills}
                onChange={(nextSkills) =>
                  setFormData((prev) => ({ ...prev, skills: nextSkills }))
                }
                suggestions={SKILL_SUGGESTIONS}
                placeholder="Type a skill (e.g. React.js) and press Add"
                emptyMessage="No technical skills added yet. Add your first skill below."
                variant="indigo"
              />
            </section>

            <section className="card">
              <TagEditor
                title="Interests"
                description="Add domains and collaboration areas you want to explore."
                items={formData.interests}
                onChange={(nextInterests) =>
                  setFormData((prev) => ({ ...prev, interests: nextInterests }))
                }
                suggestions={INTEREST_SUGGESTIONS}
                placeholder="Type an interest (e.g. Open Source) and press Add"
                emptyMessage="No interests added yet. Add your first interest below."
                variant="violet"
              />
            </section>
          </div>

          <section className="card profile-save-bar">
            <div className="profile-actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Save Changes</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setIsEditing(false);
                  setError('');
                  setFormData(mapProfileToForm(profile));
                }}
              >
                <X size={16} />
                <span>Cancel</span>
              </button>
            </div>
          </section>
        </form>
      ) : (
        <>
          <section className="card">
            <h2 className="section-title">About &amp; Academics</h2>
            <p className="profile-bio">
              {profile?.bio ||
                'No bio added yet. Click Edit Profile & Skills to introduce yourself.'}
            </p>

            <div className="profile-meta-list profile-meta-list--two-col">
              <div className="profile-meta-item">
                <GraduationCap size={16} />
                <span>
                  <strong>College:</strong>{' '}
                  {profile?.college || 'Not specified'}
                </span>
              </div>
              <div className="profile-meta-item">
                <span>
                  <strong>Department:</strong>{' '}
                  {profile?.department || 'Not specified'}
                </span>
              </div>
              <div className="profile-meta-item">
                <span>
                  <strong>Graduation Year:</strong>{' '}
                  {profile?.graduationYear || 'Not specified'}
                </span>
              </div>
              <div className="profile-meta-item">
                <span>
                  <strong>Experience:</strong>{' '}
                  {profile?.experienceLevel || 'Not specified'}
                </span>
              </div>
              <div className="profile-meta-item">
                <span>
                  <strong>Availability:</strong>{' '}
                  {profile?.availability || 'Not specified'}
                </span>
              </div>
              <div className="profile-links">
                {profile?.github ? (
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                    className="get-started-card__link"
                  >
                    <span>GitHub</span>
                    <ExternalLink size={14} />
                  </a>
                ) : (
                  <span className="section-subtitle">GitHub not added</span>
                )}

                {profile?.linkedin ? (
                  <a
                    href={profile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="get-started-card__link"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink size={14} />
                  </a>
                ) : (
                  <span className="section-subtitle">LinkedIn not added</span>
                )}
              </div>
            </div>
          </section>

          <div className="grid profile-details-grid">
            <section className="card">
              <div className="profile-section-heading">
                <div className="stat-card__icon" aria-hidden="true">
                  <Code2 size={18} />
                </div>
                <div>
                  <h2 className="section-title">Technical Skills</h2>
                  <p className="section-subtitle">
                    Core technologies you work with
                  </p>
                </div>
              </div>

              <div className="profile-tag-display">
                {profile?.skills?.length ? (
                  <div className="profile-tags">
                    {profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="tag-chip tag-chip--indigo"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="tag-editor__empty">
                    No technical skills added yet. Click &ldquo;Edit Profile
                    &amp; Skills&rdquo; to add your stack.
                  </p>
                )}
              </div>
            </section>

            <section className="card">
              <div className="profile-section-heading">
                <div className="stat-card__icon" aria-hidden="true">
                  <Compass size={18} />
                </div>
                <div>
                  <h2 className="section-title">Interests</h2>
                  <p className="section-subtitle">
                    Topics and domains you enjoy collaborating on
                  </p>
                </div>
              </div>

              <div className="profile-tag-display">
                {profile?.interests?.length ? (
                  <div className="profile-tags">
                    {profile.interests.map((interest) => (
                      <span
                        key={interest}
                        className="tag-chip tag-chip--violet"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="tag-editor__empty">
                    No interests added yet. Click &ldquo;Edit Profile &amp;
                    Skills&rdquo; to add areas you want to explore.
                  </p>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
