import type { StudyPlannerAPI } from '../shared/types/api';
import type { SupportedLocale } from '../shared/types/dto';

declare module '*.css' {
  const classes: Record<string, string>;
  export default classes;
}

declare module '*?url' {
  const url: string;
  export default url;
}

export interface BootInfo {
  theme: 'light' | 'dark' | 'system';
  lang: SupportedLocale;
  splash: boolean;
  version: string;
}

declare global {
  interface Window {
    boot?: BootInfo;
    studyPlanner: StudyPlannerAPI;
    __spBootStart?: number;
  }
}

export {};
