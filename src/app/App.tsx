import { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { router } from './routes';

export default function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.body.style.background = '#060b18';
  }, []);

  return <RouterProvider router={router} />;
}
