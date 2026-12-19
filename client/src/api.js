const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) throw new Error(payload?.error?.message || `Request failed (${response.status})`);
  return payload;
}

export const api = {
  overview: () => request('/reports/overview'),
  changes: ({ q = '', page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (q.trim()) params.set('q', q.trim());
    return request(`/changes?${params}`);
  },
  change: (id) => request(`/changes/${id}`),
  services: () => request('/services?limit=100'),
  digest: () => request('/reports/digest'),
  ingest: (event) => request('/ingest', { method: 'POST', body: JSON.stringify(event) }),
  review: (id, values) => request(`/changes/${id}/review`, { method: 'PATCH', body: JSON.stringify(values) }),
  service: (id, page = 1) => request(`/services/${id}?page=${page}&limit=20`),
};
