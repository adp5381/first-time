# Kettlebell ANT Analyzer

Production-ready web application for determining anaerobic threshold (ANT) in kettlebell swings and snatches from uploaded videos.

## Features

- Upload kettlebell swing/snatch videos (up to 5 minutes, 1080p)
- Automatic rep detection using MediaPipe pose estimation
- Movement-specific ANT calculation based on velocity drop-off
- Coach-friendly results dashboard with charts and plain-language explanations
- Dark, minimal UI optimized for mobile-first experience

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Python 3.10+ + FastAPI + MediaPipe + OpenCV
- **Analysis**: Computer vision-based rep detection with deterministic ANT calculation

## Prerequisites

- Node.js 18+ and npm
- Python 3.10+
- pip

## Installation

### Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend Setup

```bash
cd frontend
npm install
```

## Running Locally

### Start Backend (Terminal 1)

```bash
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at `http://localhost:8000`

### Start Frontend (Terminal 2)

```bash
cd frontend
npm run dev
```

Frontend will be available at `http://localhost:5173`

## Testing

1. Record or obtain a kettlebell swing/snatch video (MP4 or MOV format)
2. Open `http://localhost:5173` in your browser
3. Select the movement type (e.g., "Snatch Left")
4. Upload your video (max 500MB, up to 5 minutes)
5. Click "Analyze Set" and wait for processing
6. View results: total reps, ANT point, speed chart, and rep-by-rep breakdown

## Movement Types Supported

- Snatch Left
- Snatch Right
- Swing Left
- Swing Right
- Two-Arm Swing

## How ANT is Calculated

1. **Rep Detection**: MediaPipe pose estimation tracks wrist position frame-by-frame
2. **Movement Filtering**: Kinematic rules filter out non-swing/snatch movements
3. **Baseline Speed**: Average of first 5-10 valid reps
4. **ANT Detection**: First rep where smoothed speed drops ≥20% below baseline and stays low for 2+ reps

## API Endpoint

**POST** `/api/analyze`

Request (multipart/form-data):
- `movementType`: "snatch_left" | "snatch_right" | "swing_left" | "swing_right" | "two_arm_swing"
- `video`: video file (MP4/MOV)

Response (JSON):
```json
{
  "movementType": "snatch_left",
  "totalValidReps": 32,
  "videoDurationSeconds": 180.5,
  "baselineSpeed": 1.45,
  "antReached": true,
  "antRepIndex": 27,
  "antTimestampSeconds": 135.2,
  "dropPercentAtANT": 22.1,
  "repMetrics": [...],
  "diagnostics": {...}
}
```

## Production Deployment

### Backend (Docker)

```bash
cd backend
docker build -t kettlebell-ant-backend .
docker run -p 8000:8000 kettlebell-ant-backend
```

### Frontend

```bash
cd frontend
npm run build
# Deploy dist/ folder to Vercel, Netlify, or any static host
```

Set environment variable `VITE_API_URL` to your production backend URL.

## Future Extensions

The analysis core is decoupled from video I/O, making it straightforward to add real-time camera analysis:
- `movement_detector.py` and `ant_calculator.py` accept time-series position data
- For live mode, feed frame-by-frame wrist positions to the same functions
- Frontend can use `getUserMedia()` and send frames via WebSocket

## License

MIT
