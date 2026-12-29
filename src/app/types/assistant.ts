import type { AssistantConfigPayload, GatewayAssistant } from '../api/gateway';

export type AssistantDetail = AssistantConfigPayload;
export type DeviceType = 'workstation' | 'dev-server' | 'cloud-runner' | 'openclaw';

// Keep the gateway's existing registration kinds on the wire.
export const providerByDevice: Record<DeviceType, GatewayAssistant['provider']> = {
  workstation: 'pc',
  'dev-server': 'custom',
  'cloud-runner': 'sdk',
  openclaw: 'openclaw',
};
