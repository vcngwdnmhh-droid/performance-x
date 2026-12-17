declare const __APP_VERSION__: string;
declare const __APP_CHANNEL__: 'development' | 'testing' | 'stable';
declare const __BUILD_TIME__: string;

export type Channel = 'development' | 'testing' | 'stable';

export const APP_VERSION: string = __APP_VERSION__;
export const APP_CHANNEL: Channel = __APP_CHANNEL__;
export const BUILD_TIME: string = __BUILD_TIME__;

export const CHANNEL_LABEL: Record<Channel, string> = {
  development: 'Development',
  testing: 'Testing',
  stable: 'Stable',
};
