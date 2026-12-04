import { useLocation } from 'react-router-dom';
import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import { PageTransition } from './PageTransition.jsx';
import WorkspaceSidebar from './WorkspaceSidebar.jsx';

export default function WorkspaceLayout({ children }) {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 content-start gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-6 lg:px-7 lg:py-6">
        <WorkspaceSidebar />
        <main className="min-w-0 pb-5">
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>
      <Footer />
    </div>
  );
}
