import Sidebar from '@/components/Sidebar';
import Editor from '@/components/Editor';
import WorkspaceModal from '@/components/WorkspaceModal';
import WorkspaceCoordinator from '@/components/WorkspaceCoordinator';
import FloatingMiniPad from '@/components/FloatingMiniPad';

export default function Home() {
  return (
    <div
      className="flex h-[100dvh] w-screen overflow-hidden"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <WorkspaceCoordinator />
      <Sidebar />
      <Editor />
      <WorkspaceModal />
      <FloatingMiniPad />
    </div>
  );
}
