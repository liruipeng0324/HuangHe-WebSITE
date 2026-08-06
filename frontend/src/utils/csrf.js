export function getCsrfToken() {
  const match = document.cookie.match(/(?:^|; )csrftoken=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

export function csrfHeaders(headers = {}) {
  const token = getCsrfToken()
  return token ? { ...headers, 'X-CSRFToken': token } : headers
}
