from pydantic import BaseModel
from typing import List, Optional
from enum import Enum


class MovementType(str, Enum):
    SNATCH_LEFT = "snatch_left"
    SNATCH_RIGHT = "snatch_right"
    SWING_LEFT = "swing_left"
    SWING_RIGHT = "swing_right"
    TWO_ARM_SWING = "two_arm_swing"


class RepMetric(BaseModel):
    repIndex: int
    startTime: float
    endTime: float
    duration: float
    peakSpeed: float
    isValid: bool
    isBelowThreshold: bool


class Diagnostics(BaseModel):
    framesProcessed: int
    fps: float
    invalidRepsFiltered: int
    processingTimeSeconds: float


class AnalysisResult(BaseModel):
    movementType: str
    totalValidReps: int
    videoDurationSeconds: float
    baselineSpeed: float
    antReached: bool
    antRepIndex: Optional[int] = None
    antTimestampSeconds: Optional[float] = None
    dropPercentAtANT: Optional[float] = None
    repMetrics: List[RepMetric]
    diagnostics: Diagnostics
