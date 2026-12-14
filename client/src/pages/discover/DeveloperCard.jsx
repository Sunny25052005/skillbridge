import {
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function DeveloperCard({ developer }) {
  const [imgFailed, setImgFailed] = useState(false);

  const matchingSkillsSet = new Set(
    (developer.matchingSkills || []).map((s) => s.toLowerCase())
  );
  const matchingInterestsSet = new Set(
    (developer.matchingInterests || []).map((i) => i.toLowerCase())
  );

  const hasScore = typeof developer.compatibilityScore === 'number';

  return (
    <article className="card dev-card">
      <div className="dev-card__header">
        <div className="dev-card__identity">
          {developer.profileImage && !imgFailed ? (
            <img
              src={developer.profileImage}
              alt={`${developer.name}'s avatar`}
              className="dev-card__avatar-img"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="dev-card__avatar" aria-hidden="true">
              {getInitials(developer.name)}
            </div>
          )}

          <div className="dev-card__title-wrap">
            <h2 className="dev-card__name">{developer.name}</h2>
            <p className="dev-card__college">
              <Building2 size={14} aria-hidden="true" />
              <span>{developer.college || 'College not specified'}</span>
            </p>
          </div>
        </div>

        {hasScore && (
          <span
            className={`compat-badge ${
              developer.compatibilityScore >= 70
                ? 'compat-badge--high'
                : developer.compatibilityScore >= 35
                  ? 'compat-badge--mid'
                  : 'compat-badge--low'
            }`}
            title="Calculated by SkillBridge backend using Jaccard similarity"
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{developer.compatibilityScore}% Compatible</span>
          </span>
        )}
      </div>

      <div className="dev-card__meta">
        <span className="dev-card__meta-item">
          <GraduationCap size={14} aria-hidden="true" />
          <span>{developer.department || 'Department not specified'}</span>
        </span>
        {developer.graduationYear && (
          <span className="dev-card__meta-item">
            <Calendar size={14} aria-hidden="true" />
            <span>Class of {developer.graduationYear}</span>
          </span>
        )}
        {developer.experienceLevel && (
          <span className="dev-card__meta-item">
            <Briefcase size={14} aria-hidden="true" />
            <span>{developer.experienceLevel}</span>
          </span>
        )}
      </div>

      <p className="dev-card__bio">
        {developer.bio || 'No developer bio added yet.'}
      </p>

      <div className="dev-card__tags-section">
        <span className="dev-card__tags-label">Skills</span>
        {developer.skills?.length ? (
          <div className="dev-card__tags">
            {developer.skills.map((skill) => {
              const isMatch = matchingSkillsSet.has(skill.toLowerCase());
              return (
                <span
                  key={skill}
                  className={`dev-tag ${isMatch ? 'dev-tag--match' : 'dev-tag--indigo'}`}
                  title={isMatch ? 'Matches your skills' : undefined}
                >
                  {skill}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="dev-card__empty-tags">No skills listed</p>
        )}
      </div>

      <div className="dev-card__tags-section">
        <span className="dev-card__tags-label">Interests</span>
        {developer.interests?.length ? (
          <div className="dev-card__tags">
            {developer.interests.map((interest) => {
              const isMatch = matchingInterestsSet.has(interest.toLowerCase());
              return (
                <span
                  key={interest}
                  className={`dev-tag ${isMatch ? 'dev-tag--match' : 'dev-tag--violet'}`}
                  title={isMatch ? 'Matches your interests' : undefined}
                >
                  {interest}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="dev-card__empty-tags">No interests listed</p>
        )}
      </div>

      {(developer.github || developer.linkedin) && (
        <div className="dev-card__links">
          {developer.github && (
            <a
              href={developer.github}
              target="_blank"
              rel="noreferrer"
              className="dev-card__link"
            >
              <span>GitHub</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
          {developer.linkedin && (
            <a
              href={developer.linkedin}
              target="_blank"
              rel="noreferrer"
              className="dev-card__link"
            >
              <span>LinkedIn</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </article>
  );
}
