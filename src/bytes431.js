// Decode the base64 payload directly into its own transferable ArrayBuffer.
// Older WebViews lack the typed-array decoder. Avoid an iterable of chars
// and its temporary array even there, especially on first audio unlock.
export function bytes431(payload) {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(payload)
  const raw = atob(payload)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}
