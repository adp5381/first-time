export type MovementType =
  | 'snatch_left'
  | 'snatch_right'
  | 'swing_left'
  | 'swing_right'
  | 'two_arm_swing';

export interface RepMetric {
  repIndex: number;
  startTime: number;
  endTime: number;
  duration: number;
  peakSpeed: number;
  isValid: boolean;
  isBelowThreshold: boolean;
}

export interface Diagnostics {
  framesProcessed: number;
  fps: number;
  invalidRepsFiltered: number;
  processingTimeSeconds: number;
}

export interface AnalysisResult {
  movementType: string;
  totalValidReps: number;
  videoDurationSeconds: number;
  baselineSpeed: number;
  antReached: boolean;
  antRepIndex: number | null;
  antTimestampSeconds: number | null;
  dropPercentAtANT: number | null;
  repMetrics: RepMetric[];
  diagnostics: Diagnostics;
}

export interface MovementOption {
  value: MovementType;
  label: string;
}
