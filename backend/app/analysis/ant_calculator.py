"""
Anaerobic Threshold (ANT) calculation module.

This module determines the ANT point in a kettlebell set based on velocity drop-off.
It is movement-specific (ANT for snatch left ≠ ANT for snatch right).

The algorithm:
1. Establish baseline speed from first N valid reps (default: first 5-10 reps)
2. Apply smoothing (moving average) to rep speeds
3. Detect ANT as first rep where smoothed speed drops ≥ threshold % below baseline
   AND stays at or below that level for M consecutive reps (default: 2-3 reps)
"""

import numpy as np
from typing import List, Optional, Tuple
from dataclasses import dataclass


@dataclass
class ANTResult:
    """Result of ANT calculation."""
    baseline_speed: float
    ant_reached: bool
    ant_rep_index: Optional[int] = None
    ant_timestamp: Optional[float] = None
    drop_percent_at_ant: Optional[float] = None
    smoothed_speeds: List[float] = None
    below_threshold_flags: List[bool] = None


class ANTCalculator:
    """
    Calculates anaerobic threshold from rep speed data.

    ANT is movement-specific: each movement type (snatch left, swing right, etc.)
    has its own baseline and threshold.
    """

    def __init__(
        self,
        baseline_reps: int = 8,
        drop_threshold_percent: float = 20.0,
        consecutive_reps_required: int = 2,
        smoothing_window: int = 3
    ):
        """
        Args:
            baseline_reps: Number of initial reps to use for baseline (default: 8)
            drop_threshold_percent: % drop below baseline to trigger ANT (default: 20%)
            consecutive_reps_required: Must stay low for this many reps (default: 2)
            smoothing_window: Moving average window for speed smoothing (default: 3)
        """
        self.baseline_reps = baseline_reps
        self.drop_threshold_percent = drop_threshold_percent
        self.consecutive_reps_required = consecutive_reps_required
        self.smoothing_window = smoothing_window

    def calculate_ant(
        self,
        rep_speeds: List[float],
        rep_timestamps: List[float]
    ) -> ANTResult:
        """
        Calculate ANT from rep speed time series.

        Args:
            rep_speeds: Peak speed for each rep (in normalized units)
            rep_timestamps: Timestamp (seconds) for each rep

        Returns:
            ANTResult with baseline, ANT point, and diagnostics
        """
        if len(rep_speeds) < self.baseline_reps + self.consecutive_reps_required:
            return ANTResult(
                baseline_speed=0.0,
                ant_reached=False,
                smoothed_speeds=rep_speeds,
                below_threshold_flags=[False] * len(rep_speeds)
            )

        baseline_speed = self._calculate_baseline(rep_speeds)

        smoothed_speeds = self._smooth_speeds(rep_speeds)

        threshold_speed = baseline_speed * (1.0 - self.drop_threshold_percent / 100.0)

        ant_index, ant_timestamp, drop_percent = self._find_ant_point(
            smoothed_speeds,
            rep_timestamps,
            threshold_speed,
            baseline_speed
        )

        below_threshold_flags = [speed < threshold_speed for speed in smoothed_speeds]

        return ANTResult(
            baseline_speed=baseline_speed,
            ant_reached=(ant_index is not None),
            ant_rep_index=ant_index,
            ant_timestamp=ant_timestamp,
            drop_percent_at_ant=drop_percent,
            smoothed_speeds=smoothed_speeds,
            below_threshold_flags=below_threshold_flags
        )

    def _calculate_baseline(self, rep_speeds: List[float]) -> float:
        """
        Calculate baseline speed from initial reps.

        Uses average of first N reps to establish the "fresh" speed.
        """
        baseline_reps_data = rep_speeds[:self.baseline_reps]
        return float(np.mean(baseline_reps_data))

    def _smooth_speeds(self, rep_speeds: List[float]) -> List[float]:
        """
        Apply moving average smoothing to rep speeds.

        This reduces noise and makes ANT detection more robust.
        """
        if len(rep_speeds) < self.smoothing_window:
            return rep_speeds

        smoothed = []
        for i in range(len(rep_speeds)):
            start_idx = max(0, i - self.smoothing_window // 2)
            end_idx = min(len(rep_speeds), i + self.smoothing_window // 2 + 1)
            window = rep_speeds[start_idx:end_idx]
            smoothed.append(float(np.mean(window)))

        return smoothed

    def _find_ant_point(
        self,
        smoothed_speeds: List[float],
        rep_timestamps: List[float],
        threshold_speed: float,
        baseline_speed: float
    ) -> Tuple[Optional[int], Optional[float], Optional[float]]:
        """
        Find the first rep where speed drops below threshold and stays low.

        Returns:
            Tuple of (rep_index, timestamp, drop_percent) or (None, None, None)
        """
        for i in range(self.baseline_reps, len(smoothed_speeds)):
            if smoothed_speeds[i] < threshold_speed:
                consecutive_low = 1
                for j in range(i + 1, min(i + self.consecutive_reps_required, len(smoothed_speeds))):
                    if smoothed_speeds[j] < threshold_speed:
                        consecutive_low += 1
                    else:
                        break

                if consecutive_low >= self.consecutive_reps_required:
                    drop_percent = ((baseline_speed - smoothed_speeds[i]) / baseline_speed) * 100.0
                    return i, rep_timestamps[i], drop_percent

        return None, None, None
