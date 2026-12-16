import type { StudyPlannerAPI } from '../shared/types/api';

declare module '*.css' {
  const classes: Record<string, string>;
  export default classes;
}

export interface BootInfo {
  theme: 'light' | 'dark' | 'system';
  lang: 'en' | 'vi' | 'zh-CN';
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
