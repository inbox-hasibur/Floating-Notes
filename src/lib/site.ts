/**
 * Centralized SEO, GEO & Brand Metadata Configuration
 *
 * Reads NEXT_PUBLIC_SITE_URL (or SITE_URL) so moving from Vercel to a custom
 * domain later requires changing only a single environment variable.
 */

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://floatingnote.vercel.app';

export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
export const SITE_NAME = 'FloatingNote';
export const SITE_SHORT_NAME = 'FloatingNote';
export const SITE_DEVELOPER = 'IncodeBD';
export const SITE_MAINTAINER = 'Hasibur';
export const SITE_WEBSITE = 'https://incodebd.com';
export const SITE_GITHUB_PROFILE = 'https://github.com/inbox-hasibur';
export const SITE_REPO_URL = 'https://github.com/inbox-hasibur/FloatingNote';
export const SITE_RELEASES_URL = `${SITE_REPO_URL}/releases`;
export const SITE_APK_DOWNLOAD_URL = `${SITE_REPO_URL}/releases/download/android-latest/FloatingNote-Android.apk`;

export const SITE_TITLE =
  'FloatingNote — Online Sticky Notes & Always-on-Top Notes App';
export const SITE_DESCRIPTION =
  'Free online sticky notes & floating notes app developed by IncodeBD. Keep quick notes always on top above any desktop or mobile app without login, organize groups, paste images, Markdown & LaTeX.';

export const SITE_KEYWORDS = [
  'FloatingNote',
  'floating note',
  'floating notes',
  'foating notes',
  'sticky notes',
  'online sticky notes',
  'notes',
  'note',
  'quick notes',
  'always on top notes',
  'floating sticky notes',
  'web sticky notes',
  'notes without login',
  'keyword notes',
  'picture in picture notes',
  'markdown notes',
  'latex notes',
  'IncodeBD',
];
