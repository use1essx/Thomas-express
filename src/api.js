export async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Thomas-Client': 'web', ...options.headers },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch {
    throw new Error('Cannot connect. Check your connection and try again.');
  }
  if (
    response.status === 401 &&
    path !== '/auth/login' &&
    path !== '/auth/me' &&
    !options.signal?.aborted
  )
    window.dispatchEvent(new Event('session-expired'));
  const body = response.status === 204 ? {} : await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw Object.assign(new Error(body?.error ?? 'Something went wrong. Please try again.'), {
      status: response.status,
      fields: body?.fields,
    });
  }
  return body;
}

export const navigate = (path) => {
  window.location.hash = path;
  window.scrollTo({ top: 0 });
};
