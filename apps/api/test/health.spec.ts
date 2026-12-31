import { HealthController } from '../src/health.controller';

describe('HealthController', () => {
  const controller = new HealthController();

  it('returns ok health status', () => {
    const res = controller.getHealth();
    expect(res.status).toBe('ok');
    expect(res.service).toBe('citationguard-api');
  });

  it('returns verified capabilities', () => {
    const res = controller.getCapabilities();
    expect(res.retrievalMethods).toEqual(['lexical', 'semantic', 'hybrid']);
    expect(res.models.nli).toBe('Xenova/nli-deberta-v3-xsmall');
  });
});
