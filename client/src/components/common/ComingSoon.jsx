import { ArrowLeft, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ComingSoon({ title, description }) {
  return (
    <section className="card coming-soon-card">
      <div className="coming-soon-card__icon" aria-hidden="true">
        <Layers size={28} />
      </div>
      <span className="badge badge--indigo">Planned Module</span>
      <h1 className="coming-soon-card__title">{title}</h1>
      <p className="coming-soon-card__desc">{description}</p>
      <Link to="/" className="btn btn--primary">
        <ArrowLeft size={16} />
        <span>Back to Dashboard</span>
      </Link>
    </section>
  );
}
