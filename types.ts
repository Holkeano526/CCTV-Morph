
export enum AppStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface CCTVParams {
  cameraLabel: string;
  timestamp: string;
  location: 'Hallway' | 'Street' | 'Store' | 'Parking Lot';
  noiseLevel: 'Low' | 'Medium' | 'High';
}

export interface ProcessingResult {
  originalUrl: string;
  cctvUrl: string;
}
