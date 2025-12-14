"""
Movement detection module for kettlebell swings and snatches.

This module accepts time-series position data (frame-by-frame wrist positions)
and identifies valid kettlebell reps using kinematic signatures. It is decoupled
from video I/O to enable reuse for real-time camera streams.
"""

import numpy as np
from typing import List, Tuple, Dict
from dataclasses import dataclass


@dataclass
class Position:
    """2D position with timestamp."""
    t: float
    x: float
    y: float


@dataclass
class Rep:
    """A detected kettlebell repetition."""
    start_idx: int
    end_idx: int
    start_time: float
    end_time: float
    peak_speed: float
    is_valid: bool


class MovementDetector:
    """
    Detects kettlebell swings and snatches from wrist position time series.

    Uses kinematic signatures:
    - Repetitive sagittal-plane vertical oscillation
    - Consistent period (0.8-3.0s per rep)
    - Sufficient vertical displacement (>15% of frame height)
    - Smooth ballistic arc (not spiky/irregular)
    """

    def __init__(
        self,
        min_rep_duration: float = 0.8,
        max_rep_duration: float = 3.0,
        min_vertical_displacement: float = 0.15,
        smoothing_window: int = 5
    ):
        self.min_rep_duration = min_rep_duration
        self.max_rep_duration = max_rep_duration
        self.min_vertical_displacement = min_vertical_displacement
        self.smoothing_window = smoothing_window

    def detect_reps(self, positions: List[Position]) -> List[Rep]:
        """
        Detect kettlebell reps from wrist position time series.

        Args:
            positions: List of timestamped 2D wrist positions

        Returns:
            List of detected Rep objects
        """
        if len(positions) < 10:
            return []

        times = np.array([p.t for p in positions])
        y_positions = np.array([p.y for p in positions])

        y_smooth = self._smooth_signal(y_positions)

        peaks, troughs = self._find_peaks_and_troughs(y_smooth)

        reps = []
        for i in range(len(troughs) - 1):
            start_idx = troughs[i]
            end_idx = troughs[i + 1]

            duration = times[end_idx] - times[start_idx]
            if duration < self.min_rep_duration or duration > self.max_rep_duration:
                continue

            vertical_displacement = np.max(y_smooth[start_idx:end_idx]) - np.min(y_smooth[start_idx:end_idx])
            if vertical_displacement < self.min_vertical_displacement:
                continue

            is_valid = self._validate_rep_kinematics(
                y_smooth[start_idx:end_idx],
                times[start_idx:end_idx]
            )

            peak_speed = self._calculate_peak_speed(
                y_smooth[start_idx:end_idx],
                times[start_idx:end_idx]
            )

            rep = Rep(
                start_idx=start_idx,
                end_idx=end_idx,
                start_time=times[start_idx],
                end_time=times[end_idx],
                peak_speed=peak_speed,
                is_valid=is_valid
            )
            reps.append(rep)

        return reps

    def _smooth_signal(self, signal: np.ndarray) -> np.ndarray:
        """Apply moving average smoothing to reduce noise."""
        kernel = np.ones(self.smoothing_window) / self.smoothing_window
        return np.convolve(signal, kernel, mode='same')

    def _find_peaks_and_troughs(self, signal: np.ndarray) -> Tuple[List[int], List[int]]:
        """
        Find local peaks (top of swing/snatch) and troughs (bottom position).

        Returns:
            Tuple of (peak_indices, trough_indices)
        """
        peaks = []
        troughs = []

        for i in range(1, len(signal) - 1):
            if signal[i] > signal[i-1] and signal[i] > signal[i+1]:
                peaks.append(i)
            elif signal[i] < signal[i-1] and signal[i] < signal[i+1]:
                troughs.append(i)

        return peaks, troughs

    def _validate_rep_kinematics(self, y_segment: np.ndarray, time_segment: np.ndarray) -> bool:
        """
        Validate that the movement matches kettlebell swing/snatch kinematics.

        Checks:
        - Smooth arc (not too spiky)
        - Single peak (not multiple chaotic movements)
        - Consistent acceleration pattern
        """
        if len(y_segment) < 5:
            return False

        velocity = np.diff(y_segment) / np.diff(time_segment)

        spike_threshold = 3.0 * np.std(velocity)
        if np.any(np.abs(velocity - np.mean(velocity)) > spike_threshold):
            return False

        peaks_in_segment = 0
        for i in range(1, len(y_segment) - 1):
            if y_segment[i] > y_segment[i-1] and y_segment[i] > y_segment[i+1]:
                peaks_in_segment += 1

        if peaks_in_segment != 1:
            return False

        return True

    def _calculate_peak_speed(self, y_segment: np.ndarray, time_segment: np.ndarray) -> float:
        """
        Calculate peak vertical velocity during the rep.

        Returns:
            Peak speed in normalized units (pixels/second or m/s if calibrated)
        """
        if len(y_segment) < 2:
            return 0.0

        velocity = np.abs(np.diff(y_segment) / np.diff(time_segment))
        return float(np.max(velocity))
