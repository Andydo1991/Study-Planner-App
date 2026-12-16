import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('studyPlanner', {
  ping: (): string => 'pong',
});
