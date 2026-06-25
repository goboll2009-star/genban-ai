export function uuid() {
  return crypto.randomUUID();
}
export function now() {
  return new Date().toISOString().replace('T', ' ').split('.')[0];
}
