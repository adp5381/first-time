"""
FastAPI backend for kettlebell ANT analyzer.

Endpoints:
- POST /api/analyze: Upload video and get ANT analysis
- GET /health: Health check
"""

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import tempfile
import os
from pathlib import Path
import logging

from .models import AnalysisResult, MovementType
from .analysis.video_processor import VideoProcessor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Kettlebell ANT Analyzer API",
    description="Analyzes kettlebell videos to determine anaerobic threshold",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

video_processor = VideoProcessor()

MAX_FILE_SIZE = 500 * 1024 * 1024
ALLOWED_EXTENSIONS = {".mp4", ".mov", ".avi", ".m4v"}


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "kettlebell-ant-analyzer"}


@app.post("/api/analyze", response_model=AnalysisResult)
async def analyze_video(
    movementType: str = Form(...),
    video: UploadFile = File(...)
):
    """
    Analyze uploaded kettlebell video and determine ANT.

    Args:
        movementType: One of: snatch_left, snatch_right, swing_left, swing_right, two_arm_swing
        video: Uploaded video file (MP4, MOV, AVI, M4V)

    Returns:
        AnalysisResult with rep metrics and ANT data
    """
    try:
        movement = MovementType(movementType)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid movement type: {movementType}. Must be one of: {[m.value for m in MovementType]}"
        )

    if not video.filename:
        raise HTTPException(status_code=400, detail="No video file provided")

    file_ext = Path(video.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format: {file_ext}. Allowed: {ALLOWED_EXTENSIONS}"
        )

    video_content = await video.read()
    file_size = len(video_content)

    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large: {file_size / 1024 / 1024:.1f}MB. Max allowed: {MAX_FILE_SIZE / 1024 / 1024:.0f}MB"
        )

    logger.info(f"Processing video: {video.filename} ({file_size / 1024 / 1024:.1f}MB), movement: {movementType}")

    with tempfile.NamedTemporaryFile(delete=False, suffix=file_ext) as temp_file:
        temp_file.write(video_content)
        temp_path = temp_file.name

    try:
        result = video_processor.process_video(temp_path, movement)

        logger.info(
            f"Analysis complete: {result.totalValidReps} reps, "
            f"ANT: {'Yes' if result.antReached else 'No'} "
            f"(rep {result.antRepIndex if result.antRepIndex else 'N/A'})"
        )

        return result

    except Exception as e:
        logger.error(f"Error processing video: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Error processing video: {str(e)}"
        )

    finally:
        try:
            os.unlink(temp_path)
        except Exception as e:
            logger.warning(f"Could not delete temp file {temp_path}: {e}")


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Catch-all exception handler."""
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred. Please try again."}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
