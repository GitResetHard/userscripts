import { config } from './config';

export function initSettings(): void {
  config.debug = GM_getValue('debug', config.debug);
  config.forceVideoHq = GM_getValue('forceVideoHq', config.forceVideoHq);
  config.forceImageOrig = GM_getValue('forceImageOrig', config.forceImageOrig);
}

function toggle(key: 'debug' | 'forceVideoHq' | 'forceImageOrig'): void {
  const next = !config[key];
  GM_setValue(key, next);
  config[key] = next;
  location.reload();
}

export function registerMenuCommands(): void {
  GM_registerMenuCommand(
    `Force HQ video: ${config.forceVideoHq ? 'ON' : 'OFF'} — click to toggle`,
    () => toggle('forceVideoHq'),
  );
  GM_registerMenuCommand(
    `Original images: ${config.forceImageOrig ? 'ON' : 'OFF'} — click to toggle`,
    () => toggle('forceImageOrig'),
  );
  GM_registerMenuCommand(`Debug: ${config.debug ? 'ON' : 'OFF'} — click to toggle`, () =>
    toggle('debug'),
  );
}
