import { config } from './config';
import { observeDom } from './dom/observer';
import { hookFetch } from './network/fetch-hook';
import { hookXHR } from './network/xhr-hook';
import { spoofNetworkHints } from './network/connection';
import { initSettings, registerMenuCommands } from './settings';

// Settings must load before hooks read config.
initSettings();

spoofNetworkHints();
hookFetch();
hookXHR();
observeDom();
registerMenuCommands();

console.info(`${config.logPrefix} active (HQ video + original images)`);
