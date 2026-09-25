export interface Config {
  debug: boolean;
  forceVideoHq: boolean;
  forceImageOrig: boolean;
  readonly logPrefix: string;
}

export const config: Config = {
  debug: false,
  forceVideoHq: true,
  forceImageOrig: true,
  logPrefix: '[X Auto HQ]',
};
