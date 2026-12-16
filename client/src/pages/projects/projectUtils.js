export const getStatusBadgeClass = (status) => {
  if (status === 'Completed') return 'project-status--completed';
  if (status === 'In Progress') return 'project-status--progress';
  return 'project-status--planning';
};

export const formatProjectDate = (isoString) => {
  if (!isoString) return 'Recently added';
  return new Date(isoString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const getOwnerInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};
