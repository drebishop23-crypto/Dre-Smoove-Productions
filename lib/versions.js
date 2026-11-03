// Song-making versions, like Suno's model menu.
// The site owner (admin) gets every version and starts on the best one.
// "plans" is for later, when subscribers can sign up: free plans get the starter
// version; paid plans unlock the Pro versions, WAV downloads and rights to release.
export const VERSIONS = [
  {
    id: 'v3-pro',
    label: 'v3 Pro',
    pro: true,
    blurb: 'Newest and most realistic. Studio-quality WAV.',
    models: ['minimax/music-3.0', 'minimax/music-3'],
    fallback: 'v2.6-pro',
    wav: true,
    plans: ['admin', 'pro'],
  },
  {
    id: 'v2.6-pro',
    label: 'v2.6 Pro',
    pro: true,
    blurb: 'Full songs up to about 6 minutes. Studio-quality WAV.',
    models: ['minimax/music-2.6'],
    wav: true,
    plans: ['admin', 'pro'],
  },
  {
    id: 'v1.5',
    label: 'v1.5',
    pro: false,
    blurb: 'Starter version. Shorter songs, MP3. Needs lyrics.',
    models: ['minimax/music-1.5'],
    wav: false,
    plans: ['admin', 'pro', 'free'],
  },
];

export const DEFAULT_VERSION = 'v3-pro';

export const versionById = (id) => VERSIONS.find((v) => v.id === id) || VERSIONS.find((v) => v.id === DEFAULT_VERSION);

// "minimax/music-2.6" -> "v2.6 Pro"
export function versionLabel(model = '') {
  if (model === 'test-engine') return 'Test';
  const v = VERSIONS.find((x) => x.models.includes(model));
  if (v) return v.label;
  const m = String(model).match(/music-?([\d.]+)/i);
  return m ? `v${m[1]}` : model.includes('musicgen') ? 'Quick Beat' : 'AI';
}
