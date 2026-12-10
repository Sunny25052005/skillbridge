import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function GetStartedCard({
  title,
  description,
  actionLabel,
  to,
  icon: Icon,
}) {
  return (
    <article className="card get-started-card">
      <div className="get-started-card__icon" aria-hidden="true">
        <Icon size={20} />
      </div>
      <h3 className="get-started-card__title">{title}</h3>
      <p className="get-started-card__desc">{description}</p>
      <Link to={to} className="get-started-card__link">
        <span>{actionLabel}</span>
        <ArrowRight size={15} />
      </Link>
    </article>
  );
}
