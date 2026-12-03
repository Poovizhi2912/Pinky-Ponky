import { Link } from 'react-router-dom';
import '../styles/pages/NotFoundPage.scss';

export const NotFoundPage = () => {
  return (
    <main className="not-found-page">
      <div className="not-found-page__card">
        <span className="not-found-page__code">404</span>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has been moved.</p>
        <Link to="/" className="not-found-page__link">
          Back to Chat Dashboard
        </Link>
      </div>
    </main>
  );
};
