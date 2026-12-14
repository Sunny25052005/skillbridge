import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Filter,
  Loader2,
  LogIn,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TOKEN_STORAGE_KEY, fetchDevelopers } from '../../services/api';
import DeveloperCard from './DeveloperCard';
import './Discover.css';

const DEFAULT_FILTERS = {
  search: '',
  skills: '',
  interests: '',
  college: '',
  department: '',
  graduationYear: '',
  sort: 'compatibility',
  page: 1,
  limit: 10,
};

const QUICK_SKILL_FILTERS = ['React.js', 'Node.js', 'Python', 'JavaScript', 'C++', 'MongoDB'];

const hasActiveSearchOrFilters = (query) =>
  Boolean(
    query.search.trim() ||
      query.skills.trim() ||
      query.interests.trim() ||
      query.college.trim() ||
      query.department.trim() ||
      query.graduationYear.trim()
  );

const isValidGraduationYearInput = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const year = Number(trimmed);
  return Number.isInteger(year) && year >= 2000 && year <= 2040;
};

export default function DiscoverPage() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  );

  // Draft controlled inputs vs committed query sent to Express
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [activeQuery, setActiveQuery] = useState(DEFAULT_FILTERS);

  const [developers, setDevelopers] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    totalDevelopers: 0,
    limit: 10,
  });

  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  // Debounce text inputs so typing automatically triggers search/filters cleanly
  useEffect(() => {
    if (!token) return undefined;

    const sameTextFilters =
      filters.search === activeQuery.search &&
      filters.skills === activeQuery.skills &&
      filters.interests === activeQuery.interests &&
      filters.college === activeQuery.college &&
      filters.department === activeQuery.department &&
      filters.graduationYear === activeQuery.graduationYear;

    if (sameTextFilters || !isValidGraduationYearInput(filters.graduationYear)) {
      return undefined;
    }

    const timerId = setTimeout(() => {
      setLoading(true);
      setError('');
      setActiveQuery((prev) => ({
        ...prev,
        search: filters.search,
        skills: filters.skills,
        interests: filters.interests,
        college: filters.college,
        department: filters.department,
        graduationYear: filters.graduationYear,
        page: 1,
      }));
    }, 350);

    return () => clearTimeout(timerId);
  }, [
    token,
    filters.search,
    filters.skills,
    filters.interests,
    filters.college,
    filters.department,
    filters.graduationYear,
    activeQuery.search,
    activeQuery.skills,
    activeQuery.interests,
    activeQuery.college,
    activeQuery.department,
    activeQuery.graduationYear,
  ]);

  // Fetch developers whenever activeQuery or retryTick updates
  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();

    const loadDevelopers = async () => {
      try {
        const res = await fetchDevelopers(activeQuery, controller.signal);
        setDevelopers(Array.isArray(res.data) ? res.data : []);
        setPagination(
          res.pagination || {
            currentPage: activeQuery.page,
            totalPages: 0,
            totalDevelopers: 0,
            limit: activeQuery.limit,
          }
        );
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
            'Unable to fetch developers. Please check your connection and try again.'
        );
        setLoading(false);
      }
    };

    loadDevelopers();

    return () => controller.abort();
  }, [token, activeQuery, retryTick]);

  const handleTextFilterChange = (event) => {
    const { name, value } = event.target;
    if (error) {
      setError('');
    }
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  };

  const handleImmediateSelectChange = (event) => {
    const { name, value } = event.target;
    const parsedValue = name === 'limit' ? Number(value) : value;
    setLoading(true);
    setError('');
    setFilters((prev) => ({ ...prev, [name]: parsedValue, page: 1 }));
    setActiveQuery((prev) => ({ ...prev, [name]: parsedValue, page: 1 }));
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (!isValidGraduationYearInput(filters.graduationYear)) {
      setLoading(false);
      setError('Graduation year must be a whole year between 2000 and 2040.');
      return;
    }
    setLoading(true);
    setError('');
    setFilters((prev) => ({ ...prev, page: 1 }));
    setActiveQuery({ ...filters, page: 1 });
  };

  const handleQuickSkillClick = (skill) => {
    const nextSkill = filters.skills.trim() === skill ? '' : skill;
    setLoading(true);
    setError('');
    setFilters((prev) => ({ ...prev, skills: nextSkill, page: 1 }));
    setActiveQuery((prev) => ({ ...prev, skills: nextSkill, page: 1 }));
  };

  const handleClearSearch = () => {
    setLoading(true);
    setError('');
    setFilters((prev) => ({ ...prev, search: '', page: 1 }));
    setActiveQuery((prev) => ({ ...prev, search: '', page: 1 }));
  };

  const handleClearAllFilters = () => {
    setLoading(true);
    setError('');
    setFilters(DEFAULT_FILTERS);
    setActiveQuery(DEFAULT_FILTERS);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || loading) return;
    setLoading(true);
    setError('');
    setFilters((prev) => ({ ...prev, page: nextPage }));
    setActiveQuery((prev) => ({ ...prev, page: nextPage }));
  };

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRetryTick((prev) => prev + 1);
  };

  if (!token) {
    return (
      <section className="card discover-auth-card">
        <div className="stat-card__icon" aria-hidden="true">
          <LogIn size={22} />
        </div>
        <span className="badge badge--indigo">Authentication Required</span>
        <h1 className="coming-soon-card__title">
          Sign In to Discover Developers
        </h1>
        <p className="coming-soon-card__desc">
          Developer discovery uses your JWT token to calculate compatibility
          scores against your skills and interests while protecting student
          privacy.
        </p>
        <Link to="/profile" className="btn btn--primary">
          <LogIn size={16} />
          <span>Sign In on Profile Page</span>
        </Link>
      </section>
    );
  }

  const filtersApplied = hasActiveSearchOrFilters(activeQuery);

  return (
    <div className="discover-page">
      <section className="card discover-header">
        <div className="discover-header__title-row">
          <div className="stat-card__icon" aria-hidden="true">
            <Compass size={22} />
          </div>
          <div>
            <h1 className="section-title">Discover Developers</h1>
            <p className="section-subtitle">
              Search teammates by skills, interests, college, or department and
              rank matches by compatibility.
            </p>
          </div>
        </div>

        <form className="discover-search-form" onSubmit={handleSearchSubmit}>
          <div className="discover-search-input-wrap">
            <Search
              size={17}
              className="discover-search-icon"
              aria-hidden="true"
            />
            <input
              type="search"
              name="search"
              value={filters.search}
              onChange={handleTextFilterChange}
              placeholder="Search by name, college, department, skill, or interest..."
              aria-label="Search developers"
            />
            {filters.search && (
              <button
                type="button"
                className="discover-clear-search-btn"
                onClick={handleClearSearch}
                aria-label="Clear search"
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Search size={16} />
                <span>Search</span>
              </>
            )}
          </button>
        </form>
      </section>

      <section className="card discover-filters-card" aria-label="Filters and sorting">
        <div className="discover-filters-header">
          <div className="discover-filters-title">
            <Filter size={16} aria-hidden="true" />
            <span>Filters &amp; Sorting</span>
          </div>

          {filtersApplied && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleClearAllFilters}
            >
              <RotateCcw size={14} />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>

        <div className="discover-filters-grid">
          <label className="discover-field">
            <span>Skills (comma-separated)</span>
            <input
              type="text"
              name="skills"
              value={filters.skills}
              onChange={handleTextFilterChange}
              placeholder="e.g. React.js, Node.js"
            />
          </label>

          <label className="discover-field">
            <span>Interests (comma-separated)</span>
            <input
              type="text"
              name="interests"
              value={filters.interests}
              onChange={handleTextFilterChange}
              placeholder="e.g. Web Development, AI"
            />
          </label>

          <label className="discover-field">
            <span>College</span>
            <input
              type="text"
              name="college"
              value={filters.college}
              onChange={handleTextFilterChange}
              placeholder="e.g. Narula, NIT"
            />
          </label>

          <label className="discover-field">
            <span>Department</span>
            <input
              type="text"
              name="department"
              value={filters.department}
              onChange={handleTextFilterChange}
              placeholder="e.g. Computer Science"
            />
          </label>

          <label className="discover-field">
            <span>Graduation Year</span>
            <input
              type="number"
              name="graduationYear"
              value={filters.graduationYear}
              onChange={handleTextFilterChange}
              placeholder="e.g. 2027"
              min={2000}
              max={2040}
            />
          </label>

          <label className="discover-field">
            <span>Sort By</span>
            <select
              name="sort"
              value={filters.sort}
              onChange={handleImmediateSelectChange}
            >
              <option value="compatibility">Highest Compatibility</option>
              <option value="newest">Newest Registered</option>
              <option value="oldest">Oldest Registered</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
            </select>
          </label>

          <label className="discover-field">
            <span>Per Page</span>
            <select
              name="limit"
              value={filters.limit}
              onChange={handleImmediateSelectChange}
            >
              <option value={6}>6 developers</option>
              <option value={10}>10 developers</option>
              <option value={20}>20 developers</option>
            </select>
          </label>
        </div>

        <div className="discover-quick-skills">
          <span className="discover-quick-skills__label">Quick skill filter:</span>
          <div className="dev-card__tags">
            {QUICK_SKILL_FILTERS.map((skill) => {
              const isSelected = filters.skills.trim() === skill;
              return (
                <button
                  key={skill}
                  type="button"
                  className={`quick-filter-pill ${
                    isSelected ? 'quick-filter-pill--active' : ''
                  }`}
                  onClick={() => handleQuickSkillClick(skill)}
                >
                  {skill}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="discover-results-bar">
        <p className="discover-results-count">
          <Users size={16} aria-hidden="true" />
          <span>
            {loading
              ? 'Loading developers...'
              : `${pagination.totalDevelopers} developer${
                  pagination.totalDevelopers === 1 ? '' : 's'
                } found`}
          </span>
        </p>

        {pagination.totalPages > 0 && !loading && (
          <span className="badge badge--neutral">
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>
        )}
      </div>

      {error && (
        <section className="card discover-error-card" role="alert">
          <div className="status-banner status-banner--disconnected">
            <AlertCircle size={18} />
            <div>
              <strong>Could not load developers</strong>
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
        <section className="card discover-state-card" role="status">
          <Loader2 size={28} className="spin" />
          <h2>Finding compatible developers...</h2>
          <p>Fetching matching student profiles from SkillBridge API.</p>
        </section>
      )}

      {!loading && !error && developers.length === 0 && (
        <section className="card discover-state-card">
          <div className="stat-card__icon" aria-hidden="true">
            <Users size={22} />
          </div>
          <h2>
            {filtersApplied
              ? 'No developers match your selected filters'
              : 'No other registered developers found yet'}
          </h2>
          <p>
            {filtersApplied
              ? 'Try broadening your search keywords, changing skills/college, or clearing filters.'
              : 'Once more students register on SkillBridge, their profiles and compatibility scores will appear here.'}
          </p>
          {filtersApplied && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleClearAllFilters}
            >
              <RotateCcw size={15} />
              <span>Clear All Filters</span>
            </button>
          )}
        </section>
      )}

      {!loading && !error && developers.length > 0 && (
        <>
          <div className="discover-grid">
            {developers.map((developer) => (
              <DeveloperCard key={developer._id} developer={developer} />
            ))}
          </div>

          <nav className="card pagination-bar" aria-label="Pagination">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={pagination.currentPage <= 1 || loading}
              onClick={() => handlePageChange(pagination.currentPage - 1)}
            >
              <ChevronLeft size={16} />
              <span>Previous</span>
            </button>

            <span className="pagination-bar__info">
              Page <strong>{pagination.currentPage}</strong> of{' '}
              <strong>{pagination.totalPages}</strong>
            </span>

            <button
              type="button"
              className="btn btn--secondary"
              disabled={
                pagination.currentPage >= pagination.totalPages || loading
              }
              onClick={() => handlePageChange(pagination.currentPage + 1)}
            >
              <span>Next</span>
              <ChevronRight size={16} />
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
