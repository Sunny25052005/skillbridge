export default function StatCard({
  title,
  value,
  placeholderLabel,
  description,
  icon: Icon,
}) {
  return (
    <article className="card stat-card">
      <div className="stat-card__top">
        <div className="stat-card__icon" aria-hidden="true">
          <Icon size={20} />
        </div>
        <span className="badge badge--neutral">{placeholderLabel}</span>
      </div>

      <div className="stat-card__body">
        <h2 className="stat-card__title">{title}</h2>
        <p className="stat-card__value">{value}</p>
        <p className="stat-card__desc">{description}</p>
      </div>
    </article>
  );
}
