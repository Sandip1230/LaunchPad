import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-5 text-center">
      <div>
        <p className="accent-text font-display text-7xl font-black">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-steel-100">
          This page drifted off course
        </h1>
        <p className="mt-2 text-steel-400">The page you’re looking for doesn’t exist.</p>
        <Link to="/" className="btn btn-primary btn-lg mt-8">
          Back to home
        </Link>
      </div>
    </div>
  );
}