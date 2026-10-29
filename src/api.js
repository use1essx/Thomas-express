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
  const body = response.status === 204 ? {} : await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/me')
      window.dispatchEvent(new Event('session-expired'));
    throw Object.assign(new Error(body.error ?? 'Something went wrong. Please try again.'), {
      status: response.status,
      fields: body.fields,
    });
  }
  return body;
}

export const navigate = (path) => {
  window.location.hash = path;
  window.scrollTo({ top: 0 });
};
export const dateTime = (value) =>
  new Intl.DateTimeFormat('en-HK', {
    timeZone: 'Asia/Hong_Kong',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
