import {
  Building2,
  Crown,
  ExternalLink,
  GraduationCap,
  UserMinus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { getOwnerInitials } from '../../pages/projects/projectUtils';
import './TeamMembers.css';

export default function TeamMembers({
  members = [],
  leaderId,
  currentUserId,
  isLeader,
  maxMembers,
  removingUserId,
  onRemoveMember,
}) {
  const [confirmUserId, setConfirmUserId] = useState('');

  // Show the team leader card first, followed by remaining members
  const sortedMembers = [...members].sort((a, b) => {
    const aIsLeader = String(a._id) === String(leaderId);
    const bIsLeader = String(b._id) === String(leaderId);
    if (aIsLeader && !bIsLeader) return -1;
    if (!aIsLeader && bIsLeader) return 1;
    return 0;
  });

  return (
    <section className="team-members-section" aria-label="Team members">
      <div className="team-members-section__header">
        <div>
          <h2 className="section-title">Team Members</h2>
          <p className="section-subtitle">
            View member profiles, technical skills, interests, and team roles.
          </p>
        </div>

        <span className="badge badge--indigo">
          <Users size={13} style={{ marginRight: 5 }} aria-hidden="true" />
          {members.length} / {maxMembers} Members
        </span>
      </div>

      {sortedMembers.length === 0 ? (
        <div className="card teams-state-card">
          <Users size={24} />
          <h3>No team members found</h3>
          <p>Team membership information is currently unavailable.</p>
        </div>
      ) : (
        <div className="team-members-grid">
          {sortedMembers.map((member) => {
            const memberId = String(member._id || member);
            const memberIsLeader = memberId === String(leaderId);
            const isSelf =
              Boolean(currentUserId) && memberId === String(currentUserId);
            const isConfirming = confirmUserId === memberId;
            const isRemoving = removingUserId === memberId;

            return (
              <MemberCard
                key={memberId}
                member={member}
                memberIsLeader={memberIsLeader}
                isSelf={isSelf}
                canRemove={isLeader && !memberIsLeader}
                isConfirming={isConfirming}
                isRemoving={isRemoving}
                onStartConfirm={() => setConfirmUserId(memberId)}
                onCancelConfirm={() => setConfirmUserId('')}
                onConfirmRemove={async () => {
                  await onRemoveMember(memberId);
                  setConfirmUserId('');
                }}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

function MemberCard({
  member,
  memberIsLeader,
  isSelf,
  canRemove,
  isConfirming,
  isRemoving,
  onStartConfirm,
  onCancelConfirm,
  onConfirmRemove,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="card member-card">
      <div className="member-card__header">
        <div className="member-card__identity">
          {member.profileImage && !imgFailed ? (
            <img
              src={member.profileImage}
              alt={`${member.name || 'Member'} avatar`}
              className="member-card__avatar-img"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="member-card__avatar" aria-hidden="true">
              {getOwnerInitials(member.name)}
            </div>
          )}

          <div>
            <h3 className="member-card__name">
              {member.name || 'SkillBridge Student'}
            </h3>
            <p className="member-card__college">
              <Building2 size={13} aria-hidden="true" />
              <span>{member.college || 'College not specified'}</span>
            </p>
          </div>
        </div>

        <div className="member-card__badges">
          {memberIsLeader ? (
            <span className="member-role-badge member-role-badge--leader">
              <Crown size={12} aria-hidden="true" />
              <span>Leader</span>
            </span>
          ) : (
            <span className="member-role-badge member-role-badge--member">
              Member
            </span>
          )}
          {isSelf && <span className="badge badge--neutral">You</span>}
        </div>
      </div>

      <div className="member-card__dept">
        <GraduationCap size={14} aria-hidden="true" />
        <span>
          {member.department || 'Department not specified'}
          {member.graduationYear ? ` · Class of ${member.graduationYear}` : ''}
        </span>
      </div>

      <div className="member-card__tags-group">
        <span className="member-card__tags-label">Skills</span>
        {member.skills?.length > 0 ? (
          <div className="member-card__tags">
            {member.skills.map((skill) => (
              <span key={skill} className="member-tag member-tag--skill">
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <span className="member-card__muted">No skills listed yet</span>
        )}
      </div>

      <div className="member-card__tags-group">
        <span className="member-card__tags-label">Interests</span>
        {member.interests?.length > 0 ? (
          <div className="member-card__tags">
            {member.interests.map((interest) => (
              <span key={interest} className="member-tag member-tag--interest">
                {interest}
              </span>
            ))}
          </div>
        ) : (
          <span className="member-card__muted">No interests listed yet</span>
        )}
      </div>

      {isConfirming && canRemove && (
        <div className="member-card__confirm" role="alert">
          <span>Remove {member.name || 'this member'} from the team?</span>
          <div className="member-card__confirm-btns">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={isRemoving}
              onClick={onCancelConfirm}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger btn--sm"
              disabled={isRemoving}
              onClick={onConfirmRemove}
            >
              {isRemoving ? 'Removing...' : 'Confirm Remove'}
            </button>
          </div>
        </div>
      )}

      {(member.github || member.linkedin || canRemove) && (
        <div className="member-card__footer">
          <div className="member-card__links">
            {member.github && (
              <a
                href={member.github}
                target="_blank"
                rel="noreferrer"
                className="btn btn--secondary btn--sm"
              >
                <span>GitHub</span>
                <ExternalLink size={12} />
              </a>
            )}
            {member.linkedin && (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noreferrer"
                className="btn btn--secondary btn--sm"
              >
                <span>LinkedIn</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>

          {canRemove && !isConfirming && (
            <button
              type="button"
              className="btn btn--danger btn--sm"
              onClick={onStartConfirm}
            >
              <UserMinus size={14} />
              <span>Remove Member</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
