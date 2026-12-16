import type { StudyPlannerAPI } from '../shared/types/api';

declare module '*.css' {
  const classes: Record<string, string>;
  export default classes;
}

declare global {
  interface Window {
    studyPlanner: StudyPlannerAPI;
  }
}

export {};
