import { useEffect, useState } from 'react';
import {
  listProjectSpaces,
  type ProjectSpace,
  type ProjectSpaceStatus,
} from '../api/projects';
import { useAuth } from '../context/AuthContext';

export function useProjectSpaces(status?: ProjectSpaceStatus) {
  const { tenantId } = useAuth();
  const [projects, setProjects] = useState<ProjectSpace[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setProjects([]);
    setError('');
    listProjectSpaces({ status })
      .then((data) => {
        if (current) setProjects(data.projects);
      })
      .catch((err) => {
        if (current) setError(err.message || '无法加载项目空间');
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [tenantId, status, revision]);

  return { projects, error, loading, reload: () => setRevision((n) => n + 1) };
}
