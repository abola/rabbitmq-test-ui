import { createBrowserRouter } from 'react-router-dom';
import AppLayout from './components/Layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Exchanges from './pages/Exchanges';
import Queues from './pages/Queues';
import Bindings from './pages/Bindings';
import Messages from './pages/Messages';
import Plugins from './pages/Plugins';
import Settings from './pages/Settings';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'exchanges', element: <Exchanges /> },
      { path: 'queues', element: <Queues /> },
      { path: 'bindings', element: <Bindings /> },
      { path: 'messages', element: <Messages /> },
      { path: 'plugins', element: <Plugins /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
]);
