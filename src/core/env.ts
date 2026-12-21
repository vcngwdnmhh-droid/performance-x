declare const __APP_VERSION__: string;
declare const __APP_CHANNEL__: 'development' | 'testing' | 'stable';
declare const __BUILD_TIME__: string;
declare const __OCR_PATH__: string;
declare const __POSE_PATH__: string;

export type Channel = 'development' | 'testing' | 'stable';

export const APP_VERSION: string = __APP_VERSION__;
export const APP_CHANNEL: Channel = __APP_CHANNEL__;
export const BUILD_TIME: string = __BUILD_TIME__;
/** Own-origin directory with the OCR engine (see vite.config.ts). */
export const OCR_PATH: string = __OCR_PATH__;
export const POSE_PATH: string = __POSE_PATH__;

export const CHANNEL_LABEL: Record<Channel, string> = {
  development: 'Development',
  testing: 'Testing',
  stable: 'Stable',
};
