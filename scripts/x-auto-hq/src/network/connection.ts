import { getPageWindow } from '../utils/page';

/** Spoof navigator.connection as a fast Wi-Fi link so X starts ABR at the top. */
export function spoofNetworkHints(): void {
  const page = getPageWindow();
  const fake = {
    downlink: 10,
    downlinkMax: Infinity,
    effectiveType: '4g' as const,
    rtt: 50,
    saveData: false,
    type: 'wifi' as const,
    addEventListener(): void {},
    removeEventListener(): void {},
    dispatchEvent(): boolean {
      return false;
    },
    onchange: null as null,
  };

  for (const prop of ['connection', 'mozConnection', 'webkitConnection'] as const) {
    try {
      Object.defineProperty(page.navigator, prop, {
        configurable: true,
        get: () => fake,
      });
    } catch {
      // Some environments disallow redefining navigator properties.
    }
  }
}
