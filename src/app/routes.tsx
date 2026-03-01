import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { AssistantManage } from './pages/AssistantManage';
import { Marketplace } from './pages/Marketplace';
import { AssistantWizard } from './pages/AssistantWizard';
import { WorkspaceList } from './pages/WorkspaceList';
import { Workspace } from './pages/Workspace';
import { AvatarCity } from './pages/AvatarCity';
import { Wallet } from './pages/Wallet';
import { Insights } from './pages/Insights';
import { Ecosystem } from './pages/Ecosystem';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', Component: Dashboard },
      { path: 'dashboard/assistants', Component: AssistantManage },
      { path: 'dashboard/assistants/new', Component: AssistantWizard },
      { path: 'marketplace', Component: Marketplace },
      { path: 'workspace', Component: WorkspaceList },
      { path: 'workspace/:workspaceId', Component: Workspace },
      { path: 'avatar', Component: AvatarCity },
      { path: 'wallet', Component: Wallet },
      { path: 'insights', Component: Insights },
      { path: 'ecosystem', Component: Ecosystem },
    ],
  },
]);