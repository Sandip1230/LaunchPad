import Footer from './Footer.jsx';
import Navbar from './Navbar.jsx';
import WorkspaceSidebar from './WorkspaceSidebar.jsx';

export default function WorkspaceLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 content-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-8">
        <WorkspaceSidebar />
        <main className="min-w-0 pb-8">{children}</main>
      </div>
      <Footer />
    </div>
  );
}
