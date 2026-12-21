import { useEffect, useRef, useState } from 'react';

interface Gis {
  initialize(options: { client_id: string; callback(response: { credential: string }): void }): void;
  renderButton(element: HTMLElement, options: { theme: string; size: string; text: string; locale: string }): void;
}

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const getGis = () => (window as Window & { google?: { accounts: { id: Gis } } }).google?.accounts.id;
let scriptPromise: Promise<Gis> | undefined;

function loadGis(): Promise<Gis> {
  const existing = getGis();
  if (existing) return Promise.resolve(existing);
  if (!scriptPromise) {
    scriptPromise = new Promise<Gis>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => {
        const gis = getGis();
        if (gis) resolve(gis);
        else reject(new Error('Google Sign-In недоступний.'));
      };
      script.onerror = () => reject(new Error('Не вдалося завантажити Google Sign-In.'));
      document.head.appendChild(script);
    }).catch((error: unknown) => { scriptPromise = undefined; throw error; });
  }
  return scriptPromise;
}

export default function GoogleSignInButton({ disabled, onCredential }: {
  disabled: boolean;
  onCredential: (credential: string) => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const blocked = useRef(disabled);
  const [error, setError] = useState('');
  useEffect(() => { callback.current = onCredential; blocked.current = disabled; }, [onCredential, disabled]);
  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadGis().then(gis => {
      if (!active || !mount.current) return;
      gis.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active && !blocked.current && credential) callback.current(credential);
        },
      });
      gis.renderButton(mount.current, { theme: 'outline', size: 'large', text: 'continue_with', locale: 'uk' });
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Google Sign-In недоступний.'); });
    return () => { active = false; };
  }, []);
  if (!clientId) return <p role="status">Google Sign-In не налаштовано.</p>;
  return <div style={{ display: 'grid', justifyItems: 'center' }}>
    <div ref={mount} aria-disabled={disabled} inert={disabled} style={{ opacity: disabled ? 0.5 : 1 }} />
    {error && <p role="alert">{error}</p>}
  </div>;
}
