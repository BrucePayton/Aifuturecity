import { useEffect, useState } from 'react';
import { listMcpAssets, listSkillAssets, type AssetListQuery } from '../api/assets';

function useAssets<T>(list: (query: AssetListQuery) => Promise<{ items: T[]; total: number }>) {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState('正在加载资产…');
  useEffect(() => {
    let active = true;
    async function load() {
      const assets: T[] = [];
      while (active) {
        const page = await list({ status: 'active', limit: 100, offset: assets.length });
        assets.push(...page.items);
        if (!page.items.length || assets.length >= page.total) break;
      }
      if (active) {
        setItems(assets);
        setStatus(assets.length ? '' : '暂无可用资产');
      }
    }
    load().catch(error => {
      if (active) setStatus('资产加载失败：' + String(error));
    });
  }, [list]);
  return { items, status };
}

export function useSkills() {
  const { items, status } = useAssets(listSkillAssets);
  return { skills: items.map(({ id, name, version, tags }) => ({ id, name, version, capabilities: tags })), skillStatus: status };
}

export function useAssistantAssets() {
  const { items, status } = useAssets(listMcpAssets);
  const skills = useSkills();
  return { ...skills, tools: items.map(({ id, name, description, namespace }) => ({
    id, name, description, category: namespace,
  })), toolStatus: status };
}
