export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const apiUrl = import.meta.env.VITE_API_URL || '';
  if (apiUrl.startsWith('http')) {
    const origin = new URL(apiUrl).origin;
    return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
  }
  return url;
};
