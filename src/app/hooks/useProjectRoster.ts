import { getProjectRoster, listExpertBots } from '../api/bots';
import { useGatewayList } from './useGatewayList';

const loadRoster = async (id: string) => (await getProjectRoster(id)).roster;
const loadBots = async () => (await listExpertBots()).bots;
export const useProjectRoster = (id?: string) =>
  useGatewayList(loadRoster, id, 10000);
export const useExpertBots = () => useGatewayList(loadBots, 'bots', 30000);
