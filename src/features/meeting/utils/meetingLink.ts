/** Open HuLib reading rooms on the site where the user is already signed in. */
export function meetingLink(value: string): string {
  try {
    const url = new URL(value, 'https://local.invalid');
    const pathname = url.pathname.replace(/^\/(?:en|vi)(?=\/)/, '');
    if ((url.protocol === 'https:' || url.protocol === 'http:')
      && pathname === '/reading'
      && /^session-\d+$/.test(url.searchParams.get('channel') ?? '')
      && url.searchParams.has('token')) {
      return `${pathname}${url.search}${url.hash}`;
    }
  } catch {
    // Leave other links unchanged.
  }
  return value;
}
