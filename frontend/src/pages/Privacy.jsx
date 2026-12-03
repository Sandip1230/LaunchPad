import { Link } from 'react-router-dom';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';

export default function Privacy() {
  return (
    <WorkspaceLayout>
      <article className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl font-semibold text-steel-100">Privacy and cookie details</h1>
        <p className="mt-4 leading-7 text-steel-300">
          LaunchPad uses essential browser storage for your authenticated session and selected project.
          If you choose “Allow attribution,” it stores the first campaign tags (utm_source,
          utm_medium, utm_campaign, utm_term, and utm_content) found in the URL and sends them with
          account creation. This first-party attribution is used to understand which invitations
          brought teammates to the workspace. LaunchPad does not load an advertising tracker.
        </p>
        <p className="mt-4 leading-7 text-steel-300">
          You can change your choice at any time using Cookie settings in the footer. Choosing
          “Essential only” removes saved campaign attribution. Sign-in remains available either way.
        </p>
        <p className="mt-4 leading-7 text-steel-300">
          Profile photos uploaded by members are stored with LaunchPad’s database and displayed in
          the relevant project roster.
        </p>
        <button
          type="button"
          className="btn btn-ghost mt-6"
          onClick={() => window.dispatchEvent(new Event('launchpad:cookie-settings'))}
        >
          Cookie settings
        </button>
        <Link to="/" className="ml-3 text-sm font-semibold text-accent-200 underline underline-offset-4">
          Back to LaunchPad
        </Link>
      </article>
    </WorkspaceLayout>
  );
}
