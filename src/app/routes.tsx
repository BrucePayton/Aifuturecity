import { createBrowserRouter, Navigate, useParams } from 'react-router';
import { Layout } from './components/Layout';

function RedirectEditToConfig() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={id ? `/dashboard/assistants/${id}/config` : '/dashboard/assistants'} replace />;
}
import { Dashboard } from './pages/Dashboard';
import { AssistantManage } from './pages/AssistantManage';
import { Marketplace } from './pages/Marketplace';
import { SkillStore } from './pages/SkillStore';
import { TopUpPage } from './pages/TopUpPage';
import { WithdrawPage } from './pages/WithdrawPage';
import { AssistantWizard } from './pages/AssistantWizard';
import { AssistantConfigPage } from './pages/AssistantConfigPage';
import { WorkspaceList } from './pages/WorkspaceList';
import { Workspace } from './pages/Workspace';
import { AvatarCity } from './pages/AvatarCity';
import { Wallet } from './pages/Wallet';
import { Insights } from './pages/Insights';
import { Ecosystem } from './pages/Ecosystem';
import { TrainingGroundIndex } from './pages/TrainingGroundIndex';
import { TrainingSession } from './pages/TrainingSession';
import { TeamPage } from './pages/TeamPage';
import { ClusterPage } from './pages/ClusterPage';
import { QueuePage } from './pages/QueuePage';
import { TaskDetailPage } from './pages/TaskDetailPage';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', Component: Dashboard },
      { path: 'dashboard/assistants', Component: AssistantManage },
      { path: 'dashboard/assistants/new', Component: AssistantWizard },
      { path: 'dashboard/assistants/:id/config', Component: AssistantConfigPage },
      { path: 'dashboard/assistants/:id/edit', Component: RedirectEditToConfig },
      { path: 'dashboard/training', Component: TrainingGroundIndex },
      { path: 'dashboard/training/:assistantId', Component: TrainingSession },
      { path: 'marketplace', Component: Marketplace },
      { path: 'skill-store', Component: SkillStore },
      { path: 'topup', Component: TopUpPage },
      { path: 'withdraw', Component: WithdrawPage },
      { path: 'workspace', Component: WorkspaceList },
      { path: 'workspace/:workspaceId', Component: Workspace },
      { path: 'avatar', Component: AvatarCity },
      { path: 'wallet', Component: Wallet },
      { path: 'insights', Component: Insights },
      { path: 'ecosystem', Component: Ecosystem },
      { path: 'teams', Component: TeamPage },
      { path: 'cluster', Component: ClusterPage },
      { path: 'queue', Component: QueuePage },
      { path: 'tasks/:taskId', Component: TaskDetailPage },
    ],
  },
]);