"""
Video processing module using MediaPipe for pose estimation.

This module:
1. Decodes uploaded video into frames
2. Uses MediaPipe Pose to extract wrist keypoints
3. Feeds position time series to MovementDetector
4. Aggregates rep metrics and passes to ANTCalculator
5. Returns structured analysis results

Supports 5-minute 1080p videos at 30fps (~9000 frames).
Downsamples to 15fps for processing efficiency while maintaining accuracy.
"""

import cv2
import mediapipe as mp
import numpy as np
from typing import List, Optional
import time
from pathlib import Path

from .movement_detector import MovementDetector, Position, Rep
from .ant_calculator import ANTCalculator, ANTResult
from ..models import AnalysisResult, RepMetric, Diagnostics, MovementType


class VideoProcessor:
    """Processes kettlebell videos and determines ANT."""

    def __init__(self):
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        self.movement_detector = MovementDetector()
        self.ant_calculator = ANTCalculator()

    def process_video(
        self,
        video_path: str,
        movement_type: MovementType
    ) -> AnalysisResult:
        """
        Process uploaded video and calculate ANT.

        Args:
            video_path: Path to uploaded video file
            movement_type: Type of movement (snatch_left, swing_right, etc.)

        Returns:
            AnalysisResult with rep metrics and ANT analysis
        """
        start_time = time.time()

        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError("Could not open video file")

        original_fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = total_frames / original_fps if original_fps > 0 else 0

        target_fps = 15
        frame_skip = max(1, int(original_fps / target_fps))

        positions = self._extract_wrist_positions(
            cap,
            movement_type,
            frame_skip,
            original_fps
        )

        cap.release()

        if len(positions) < 10:
            processing_time = time.time() - start_time
            return self._empty_result(movement_type, duration, processing_time, len(positions))

        reps = self.movement_detector.detect_reps(positions)

        valid_reps = [rep for rep in reps if rep.is_valid]

        if len(valid_reps) < 5:
            processing_time = time.time() - start_time
            return self._empty_result(
                movement_type,
                duration,
                processing_time,
                len(positions),
                len(reps) - len(valid_reps)
            )

        rep_speeds = [rep.peak_speed for rep in valid_reps]
        rep_timestamps = [rep.start_time for rep in valid_reps]

        ant_result = self.ant_calculator.calculate_ant(rep_speeds, rep_timestamps)

        rep_metrics = self._build_rep_metrics(valid_reps, ant_result)

        processing_time = time.time() - start_time

        return AnalysisResult(
            movementType=movement_type.value,
            totalValidReps=len(valid_reps),
            videoDurationSeconds=duration,
            baselineSpeed=ant_result.baseline_speed,
            antReached=ant_result.ant_reached,
            antRepIndex=ant_result.ant_rep_index,
            antTimestampSeconds=ant_result.ant_timestamp,
            dropPercentAtANT=ant_result.drop_percent_at_ant,
            repMetrics=rep_metrics,
            diagnostics=Diagnostics(
                framesProcessed=len(positions),
                fps=target_fps,
                invalidRepsFiltered=len(reps) - len(valid_reps),
                processingTimeSeconds=processing_time
            )
        )

    def _extract_wrist_positions(
        self,
        cap: cv2.VideoCapture,
        movement_type: MovementType,
        frame_skip: int,
        fps: float
    ) -> List[Position]:
        """
        Extract wrist position time series from video using MediaPipe.

        Args:
            cap: OpenCV VideoCapture object
            movement_type: Determines which wrist to track
            frame_skip: Process every Nth frame
            fps: Original video FPS

        Returns:
            List of Position objects (time-stamped 2D coordinates)
        """
        positions = []
        frame_count = 0

        wrist_landmark = self._get_wrist_landmark(movement_type)

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            if frame_count % frame_skip != 0:
                frame_count += 1
                continue

            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = self.pose.process(frame_rgb)

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                if wrist_landmark == "both":
                    left_wrist = landmarks[self.mp_pose.PoseLandmark.LEFT_WRIST]
                    right_wrist = landmarks[self.mp_pose.PoseLandmark.RIGHT_WRIST]
                    x = (left_wrist.x + right_wrist.x) / 2.0
                    y = (left_wrist.y + right_wrist.y) / 2.0
                else:
                    wrist = landmarks[wrist_landmark]
                    x = wrist.x
                    y = wrist.y

                timestamp = frame_count / fps

                positions.append(Position(t=timestamp, x=x, y=y))

            frame_count += 1

        return positions

    def _get_wrist_landmark(self, movement_type: MovementType):
        """
        Determine which wrist to track based on movement type.

        Returns:
            MediaPipe landmark constant or "both" for two-arm movements
        """
        if movement_type in [MovementType.SNATCH_LEFT, MovementType.SWING_LEFT]:
            return self.mp_pose.PoseLandmark.LEFT_WRIST
        elif movement_type in [MovementType.SNATCH_RIGHT, MovementType.SWING_RIGHT]:
            return self.mp_pose.PoseLandmark.RIGHT_WRIST
        else:
            return "both"

    def _build_rep_metrics(self, valid_reps: List[Rep], ant_result: ANTResult) -> List[RepMetric]:
        """Build RepMetric objects for each valid rep."""
        metrics = []
        for i, rep in enumerate(valid_reps):
            below_threshold = ant_result.below_threshold_flags[i] if ant_result.below_threshold_flags else False

            metrics.append(RepMetric(
                repIndex=i,
                startTime=rep.start_time,
                endTime=rep.end_time,
                duration=rep.end_time - rep.start_time,
                peakSpeed=rep.peak_speed,
                isValid=rep.is_valid,
                isBelowThreshold=below_threshold
            ))

        return metrics

    def _empty_result(
        self,
        movement_type: MovementType,
        duration: float,
        processing_time: float,
        frames_processed: int,
        invalid_reps: int = 0
    ) -> AnalysisResult:
        """Return empty result when insufficient data."""
        return AnalysisResult(
            movementType=movement_type.value,
            totalValidReps=0,
            videoDurationSeconds=duration,
            baselineSpeed=0.0,
            antReached=False,
            antRepIndex=None,
            antTimestampSeconds=None,
            dropPercentAtANT=None,
            repMetrics=[],
            diagnostics=Diagnostics(
                framesProcessed=frames_processed,
                fps=15.0,
                invalidRepsFiltered=invalid_reps,
                processingTimeSeconds=processing_time
            )
        )

    def __del__(self):
        """Clean up MediaPipe resources."""
        if hasattr(self, 'pose'):
            self.pose.close()
