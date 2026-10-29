export function fail(status, message, fields) {
  throw Object.assign(new Error(message), { status, fields });
}
