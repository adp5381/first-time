# 🏋️ KB Velocity Tracker

A real-time kettlebell velocity tracking web application that uses computer vision to detect anaerobic threshold via velocity drop-off analysis.

## 🎯 Overview

This application tracks wrist movement during kettlebell swings using MediaPipe Pose detection, calculates real-time velocity, and alerts users when velocity drops 20-25% from baseline - indicating they've reached their anaerobic threshold.

**Live Demo:** [Deploy to see your URL]

## ✨ Features

- **Real-Time Velocity Tracking**: Uses MediaPipe Pose to track wrist keypoints at 30+ FPS
- **Automatic Rep Detection**: Detects reps based on velocity peaks and valleys
- **Baseline Calculation**: Establishes baseline from first 2-3 reps
- **Threshold Alerts**:
  - ⚠️ Warning at 20% velocity drop
  - 🛑 Stop recommendation at 25% velocity drop
- **Visual Feedback**:
  - Live skeleton overlay on video
  - Color-coded status indicators (green/yellow/orange/red)
  - Real-time metrics display
- **Results Tracking**: Saves test results to browser localStorage
- **Mobile Responsive**: Works on iOS Safari and Chrome Android
- **No Backend Required**: Pure client-side application

## 🚀 Quick Start

### Prerequisites

- Modern web browser with camera access
- HTTPS connection (required for camera API)

### Local Development

1. Clone the repository:
```bash
git clone https://github.com/yourusername/kb-velocity-tracker.git
cd kb-velocity-tracker
```

2. Serve the files using any local server:

**Python 3:**
```bash
python -m http.server 8000
```

**Node.js (http-server):**
```bash
npx http-server -p 8000
```

**VS Code Live Server:**
- Install "Live Server" extension
- Right-click `index.html` → "Open with Live Server"

3. Open browser to `http://localhost:8000`

> **Note:** Camera access requires HTTPS in production. Use `localhost` for development.

## 📦 Deployment to Vercel

### Option 1: GitHub Integration (Recommended)

1. **Push to GitHub:**
```bash
git init
git add .
git commit -m "Initial commit: KB Velocity Tracker"
git branch -M main
git remote add origin https://github.com/yourusername/kb-velocity-tracker.git
git push -u origin main
```

2. **Deploy on Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Vercel auto-detects settings (no build needed)
   - Click "Deploy"

3. **Configuration:**
   - Framework Preset: Other
   - Build Command: (leave empty)
   - Output Directory: `./` (root)
   - The `vercel.json` file configures required CORS headers automatically

### Option 2: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel
```

Follow the prompts. Vercel will automatically configure the static site.

### Post-Deployment

- Your app will be live at: `https://your-project.vercel.app`
- Camera access will work (HTTPS enabled by default)
- Results will be saved per-browser using localStorage

## 📖 Usage Instructions

### Setup

1. **Grant Camera Permission**: Click "Start Test" and allow camera access when prompted
2. **Position Yourself**: Step back so the camera can see your full upper body
3. **Check Skeleton Overlay**: You should see green lines connecting your pose landmarks

### Running a Test

1. **Click "Start Test"**: The app begins tracking
2. **Perform Kettlebell Swings**: Use consistent form
3. **Baseline Calibration**: After 2-3 reps, baseline is automatically set
4. **Continue Swings**: Monitor velocity metrics in real-time
5. **Watch for Alerts**:
   - Status turns **Yellow** at 15% drop (caution)
   - Status turns **Orange** at 20% drop (warning alert)
   - Status turns **Red** at 25% drop (stop recommendation)
6. **Stop Test**: Click "Stop Test" when finished or when 25% threshold is reached

### Interpreting Results

- **Baseline Velocity**: Average peak velocity from first 2-3 reps
- **Current Velocity**: Real-time wrist velocity
- **Peak Velocity**: Highest velocity achieved during test
- **Velocity Drop %**: Percentage drop from baseline
- **Rep Count**: Automatically detected reps

**Velocity Drop Zones:**
- 0-15%: Optimal (Green)
- 15-20%: Caution (Yellow)
- 20-25%: Warning (Orange) - Approaching threshold
- 25%+: Critical (Red) - Anaerobic threshold reached

### Best Practices

- Ensure good lighting for better pose detection
- Wear contrasting clothing against background
- Maintain consistent swing form
- Keep full upper body in frame
- Avoid rapid side-to-side movement

## 🛠 Technical Architecture

### Tech Stack

- **Frontend**: Vanilla JavaScript (ES6+)
- **Pose Detection**: MediaPipe Pose Landmarker (LITE model)
- **Rendering**: HTML5 Canvas
- **Styling**: CSS3 with CSS Grid/Flexbox
- **Storage**: Browser localStorage
- **Deployment**: Vercel (static hosting)

### Key Calculations

**Velocity Calculation:**
```javascript
distance = √((x2-x1)² + (y2-y1)²) × pixelToMeterRatio
velocity = distance / timeDelta
smoothedVelocity = 3-frame rolling average
```

**Calibration:**
- Uses shoulder width (~0.4m reference) to convert pixels to meters
- Automatically calibrates on first pose detection

**Rep Detection:**
- Upward phase: velocity > 0.3 m/s
- Peak detected: velocity drops < 0.2 m/s
- Rep counted on each peak-to-valley transition

**Baseline:**
- Average of first 3 rep peak velocities
- Locked after calculation

**Threshold:**
- Velocity drop % = ((baseline - currentPeak) / baseline) × 100
- Warning at 20%, Critical at 25%

### File Structure

```
kb-velocity-tracker/
├── index.html          # Main HTML structure
├── style.css           # Responsive styles
├── app.js              # Core application logic
├── vercel.json         # Vercel CORS configuration
├── .gitignore          # Git ignore rules
└── README.md           # This file
```

### Browser Compatibility

- ✅ Chrome 90+ (Desktop & Android)
- ✅ Safari 14+ (Desktop & iOS)
- ✅ Firefox 88+
- ✅ Edge 90+

**Requirements:**
- WebRTC (getUserMedia API)
- Canvas API
- localStorage
- ES6+ JavaScript support

## 🐛 Troubleshooting

### Camera Not Working

**Issue**: "Camera access denied"
- **Fix**: Grant camera permissions in browser settings
- Chrome: Settings → Privacy → Camera → Allow for your domain
- Safari: Settings → Websites → Camera → Allow

**Issue**: Camera shows black screen
- **Fix**: Ensure no other app is using the camera
- Close other video conferencing apps
- Restart browser

### Pose Detection Issues

**Issue**: "Pose lost" warning appears frequently
- **Fix**: Improve lighting conditions
- Ensure full upper body is visible in frame
- Move to area with solid background
- Wear contrasting colors

**Issue**: Skeleton overlay not appearing
- **Fix**: Step back to get full body in frame
- Check that MediaPipe loaded (see browser console)
- Refresh page if MediaPipe fails to load

### Performance Issues

**Issue**: Laggy video or low FPS
- **Fix**: Close other browser tabs/apps
- Use Chrome for best GPU acceleration
- Reduce video quality if needed (edit CONFIG in app.js)

### Velocity Tracking Issues

**Issue**: Velocity seems incorrect
- **Fix**: Ensure shoulders are visible for calibration
- Maintain consistent distance from camera
- Perform swings in vertical plane (avoid side-to-side)

**Issue**: Reps not being detected
- **Fix**: Increase swing amplitude
- Ensure velocity exceeds thresholds (0.3 m/s up, 0.2 m/s down)
- Check that wrist is being tracked (green dot should appear)

## 🔧 Advanced Configuration

Edit configuration constants in `app.js`:

```javascript
const CONFIG = {
    VIDEO_WIDTH: 640,                    // Video width in pixels
    VIDEO_HEIGHT: 480,                   // Video height in pixels
    ROLLING_AVERAGE_FRAMES: 3,           // Smoothing window
    BASELINE_REPS: 3,                    // Reps for baseline calculation
    THRESHOLD_WARNING: 20,               // Warning threshold (%)
    THRESHOLD_CRITICAL: 25,              // Critical threshold (%)
    VELOCITY_THRESHOLD_UP: 0.3,          // Upward velocity threshold (m/s)
    VELOCITY_THRESHOLD_DOWN: 0.2,        // Downward velocity threshold (m/s)
    REFERENCE_SHOULDER_WIDTH: 0.4,       // Shoulder width reference (m)
    MIN_POSE_DETECTION_CONFIDENCE: 0.5,  // Pose detection confidence
    MIN_TRACKING_CONFIDENCE: 0.5         // Tracking confidence
};
```

## 📊 Data Privacy

- **No Data Transmission**: All processing happens client-side
- **No Server Storage**: No data is sent to any server
- **Local Storage Only**: Results saved in browser localStorage
- **Camera Feed**: Video never leaves your device
- **No Analytics**: No tracking or analytics included

## 🤝 Contributing

Contributions welcome! Please feel free to submit issues or pull requests.

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🙏 Acknowledgments

- [MediaPipe](https://mediapipe.dev/) by Google for pose detection
- [Vercel](https://vercel.com) for hosting platform

## 📞 Support

For issues or questions:
1. Check the [Troubleshooting](#-troubleshooting) section
2. Review browser console for error messages
3. Open an issue on GitHub

---

**Built with ❤️ for the kettlebell community**

*Track your velocity. Know your limits. Train smarter.*
