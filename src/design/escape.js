const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Makes a value safe to put into an HTML string, as text or as a quoted attribute. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ENTITIES[char])
