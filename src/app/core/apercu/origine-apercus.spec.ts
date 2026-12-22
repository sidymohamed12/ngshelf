import { chargerApercu, origineDediee } from './origine-apercus';

describe('origineDediee', () => {
  it('accepte une autre origine que celle du site', () => {
    expect(origineDediee('https://apercus.example/', 'https://site.example')).toBe(
      'https://apercus.example',
    );
    expect(origineDediee('http://localhost:4201', 'http://localhost:4200')).toBe(
      'http://localhost:4201',
    );
  });

  it('refuse l’origine du site, une adresse invalide ou opaque', () => {
    expect(origineDediee('https://site.example', 'https://site.example')).toBeNull();
    expect(origineDediee('apercus', 'https://site.example')).toBeNull();
    expect(origineDediee('data:text/html,x', 'https://site.example')).toBeNull();
    expect(origineDediee(null, 'https://site.example')).toBeNull();
  });
});

describe('chargerApercu', () => {
  it('sans origine dédiée : chemin du site et origine opaque', () => {
    const iframe = document.createElement('iframe');
    chargerApercu(iframe, null, '/apercu/boutons');
    expect(iframe.getAttribute('src')).toBe('/apercu/boutons');
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts');
  });

  it('avec une origine dédiée : adresse complète, et l’aperçu garde son origine', () => {
    const iframe = document.createElement('iframe');
    chargerApercu(iframe, 'https://apercus.example', '/apercu/boutons');
    expect(iframe.getAttribute('src')).toBe('https://apercus.example/apercu/boutons');
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin');
  });
});
