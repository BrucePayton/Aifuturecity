import { createBrowserRouter, Navigate, useParams } from 'react-router';
import { Layout } from './components/Layout';
import { RouteErrorBoundary } from './components/ErrorBoundary';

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
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', Component: Dashboard, errorElement: <RouteErrorBoundary /> },
      { path: 'dashboard/assistants', Component: AssistantManage, errorElement: <RouteErrorBoundary /> },
      { path: 'dashboard/assistants/new', Component: AssistantWizard, errorElement: <RouteErrorBoundary /> },
      { path: 'dashboard/assistants/:id/config', Component: AssistantConfigPage, errorElement: <RouteErrorBoundary /> },
      { path: 'dashboard/assistants/:id/edit', Component: RedirectEditToConfig, errorElement: <RouteErrorBoundary /> },
      { path: 'dashboard/training', Component: TrainingGroundIndex, errorElement: <RouteErrorBoundary /> },
      { path: 'dashboard/training/:assistantId', Component: TrainingSession, errorElement: <RouteErrorBoundary /> },
      { path: 'marketplace', Component: Marketplace, errorElement: <RouteErrorBoundary /> },
      { path: 'skill-store', Component: SkillStore, errorElement: <RouteErrorBoundary /> },
      { path: 'topup', Component: TopUpPage, errorElement: <RouteErrorBoundary /> },
      { path: 'withdraw', Component: WithdrawPage, errorElement: <RouteErrorBoundary /> },
      { path: 'workspace', Component: WorkspaceList, errorElement: <RouteErrorBoundary /> },
      { path: 'workspace/:workspaceId', Component: Workspace, errorElement: <RouteErrorBoundary /> },
      { path: 'avatar', Component: AvatarCity, errorElement: <RouteErrorBoundary /> },
      { path: 'wallet', Component: Wallet, errorElement: <RouteErrorBoundary /> },
      { path: 'insights', Component: Insights, errorElement: <RouteErrorBoundary /> },
      { path: 'ecosystem', Component: Ecosystem, errorElement: <RouteErrorBoundary /> },
      { path: 'teams', Component: TeamPage, errorElement: <RouteErrorBoundary /> },
      { path: 'cluster', Component: ClusterPage, errorElement: <RouteErrorBoundary /> },
      { path: 'queue', Component: QueuePage, errorElement: <RouteErrorBoundary /> },
      { path: 'tasks/:taskId', Component: TaskDetailPage, errorElement: <RouteErrorBoundary /> },
    ],
  },
]);
