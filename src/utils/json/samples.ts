import type { JsonValue } from '../../types/json';

export interface SampleDoc {
  name: string;
  raw: string;
}

export const SAMPLES: SampleDoc[] = [
  {
    name: 'User Profile',
    raw: JSON.stringify(
      {
        id: 'usr_8a2f1c',
        name: 'Sarah Chen',
        email: 'sarah.chen@example.com',
        verified: true,
        age: 28,
        followers: 1284,
        address: {
          street: '742 Evergreen Terrace',
          city: 'Springfield',
          country: 'US',
          geo: { lat: 44.0521, lng: -123.0868 },
        },
        skills: ['TypeScript', 'React', 'Rust', 'PostgreSQL'],
        preferences: { theme: 'system', notifications: { email: true, sms: false } },
      },
      null,
      2
    ),
  },
  {
    name: 'API Response',
    raw: JSON.stringify(
      {
        status: 200,
        ok: true,
        timestamp: 1734000000,
        data: {
          users: [
            { id: 1, username: 'alex', active: true, lastSeen: '2026-08-12T10:00:00Z' },
            { id: 2, username: 'jamie', active: false, lastSeen: '2026-07-30T15:42:00Z' },
            { id: 3, username: 'morgan', active: true, lastSeen: '2026-08-12T08:11:00Z' },
          ],
          pagination: { page: 1, perPage: 20, total: 3, hasMore: false },
        },
        requestId: 'req_a7b9c2',
      },
      null,
      2
    ),
  },
  {
    name: 'Products Catalog',
    raw: JSON.stringify(
      {
        catalog: {
          electronics: [
            { sku: 'EL-001', name: 'Wireless Headphones', price: 199.99, inStock: true, tags: ['audio', 'wireless'] },
            { sku: 'EL-002', name: 'Mechanical Keyboard', price: 149.0, inStock: false, tags: ['input', 'mechanical'] },
          ],
          apparel: [
            { sku: 'AP-101', name: 'Cotton T-Shirt', price: 24.99, inStock: true, sizes: ['S', 'M', 'L', 'XL'] },
          ],
        },
        lastUpdated: '2026-08-10T00:00:00Z',
        currency: 'USD',
      },
      null,
      2
    ),
  },
  {
    name: 'Nested Configuration',
    raw: JSON.stringify(
      {
        build: {
          name: 'production',
          version: '3.4.1',
          compiler: { name: 'rustc', version: '1.83.0', flags: ['-O', '--target=x86_64-unknown-linux-gnu'] },
          features: {
            experimental: { enabled: true, list: ['simd', 'wasm-component-model'] },
            stable: { enabled: true, list: ['json5', 'async-runtime'] },
          },
          env: {
            DATABASE_URL: 'postgres://localhost/app',
            REDIS_HOST: '10.0.0.1',
            FEATURE_FLAGS: { newDashboard: true, betaSearch: false },
            LOG_LEVEL: 'info',
          },
          metrics: { totalRPS: 12453, p95LatencyMs: 12, errorRate: 0.002 },
        },
      },
      null,
      2
    ),
  },
];

export const getSampleRaw = (name: string): JsonValue | null => {
  const s = SAMPLES.find((x) => x.name === name);
  return s ? JSON.parse(s.raw) : null;
};
