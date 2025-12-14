/**
 * KB Velocity Tracker - Main Application
 * Tracks kettlebell velocity using MediaPipe Pose to detect anaerobic threshold
 */

// Global Variables
let poseLandmarker;
let webcamRunning = false;
let testRunning = false;
let lastVideoTime = -1;
let animationFrameId = null;

// Tracking State
const state = {
    // Position tracking
    previousPosition: null,
    previousTimestamp: null,

    // Velocity tracking
    velocityHistory: [], // For rolling average
    currentVelocity: 0,
    peakVelocity: 0,
    currentRepPeakVelocity: 0,

    // Rep detection
    repCount: 0,
    repPeakVelocities: [],
    isMovingUp: false,
    velocityPeakDetected: false,

    // Baseline and threshold
    baseline: null,
    baselineCalculated: false,
    velocityDrop: 0,

    // Alerts
    alert20Shown: false,
    alert25Shown: false,

    // Calibration
    shoulderWidthPixels: null,
    pixelToMeterRatio: null
};

// Configuration
const CONFIG = {
    VIDEO_WIDTH: 640,
    VIDEO_HEIGHT: 480,
    ROLLING_AVERAGE_FRAMES: 3,
    BASELINE_REPS: 3,
    THRESHOLD_WARNING: 20, // 20% velocity drop warning
    THRESHOLD_CRITICAL: 25, // 25% velocity drop critical
    VELOCITY_THRESHOLD_UP: 0.3, // m/s - moving up threshold
    VELOCITY_THRESHOLD_DOWN: 0.2, // m/s - moving down threshold
    REFERENCE_SHOULDER_WIDTH: 0.4, // meters - approximate shoulder width
    MIN_POSE_DETECTION_CONFIDENCE: 0.5,
    MIN_TRACKING_CONFIDENCE: 0.5
};

// DOM Elements
const elements = {
    webcam: document.getElementById('webcam'),
    canvas: document.getElementById('canvas'),
    canvasCtx: document.getElementById('canvas').getContext('2d'),
    startBtn: document.getElementById('startBtn'),
    stopBtn: document.getElementById('stopBtn'),
    resetBtn: document.getElementById('resetBtn'),
    statusText: document.getElementById('status-text'),
    currentVelocity: document.getElementById('currentVelocity'),
    peakVelocity: document.getElementById('peakVelocity'),
    baselineVelocity: document.getElementById('baselineVelocity'),
    velocityDrop: document.getElementById('velocityDrop'),
    repCount: document.getElementById('repCount'),
    statusIndicator: document.getElementById('statusIndicator'),
    statusBarFill: document.getElementById('statusBarFill'),
    statusCard: document.getElementById('statusCard'),
    alertBox: document.getElementById('alertBox'),
    alertText: document.getElementById('alertText'),
    currentTestResult: document.getElementById('currentTestResult'),
    currentTestDetails: document.getElementById('currentTestDetails'),
    savedResults: document.getElementById('savedResults')
};

/**
 * Initialize MediaPipe Pose Landmarker
 */
async function initializeMediaPipe() {
    console.log('Initializing MediaPipe Pose Landmarker...');

    try {
        const vision = await window.FaceLandmarker ? window : await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/vision_bundle.js');
        const { PoseLandmarker, FilesetResolver } = vision;

        // Load the pose landmarker model
        const filesetResolver = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        poseLandmarker = await PoseLandmarker.createFromOptions(filesetResolver, {
            baseOptions: {
                modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
                delegate: "GPU"
            },
            runningMode: "VIDEO",
            numPoses: 1,
            minPoseDetectionConfidence: CONFIG.MIN_POSE_DETECTION_CONFIDENCE,
            minTrackingConfidence: CONFIG.MIN_TRACKING_CONFIDENCE
        });

        console.log('✓ MediaPipe Pose Landmarker initialized successfully');
        updateStatus('MediaPipe loaded. Click Start Test to begin.');
        elements.startBtn.disabled = false;

    } catch (error) {
        console.error('MediaPipe initialization error:', error);
        updateStatus('Error loading MediaPipe. Please refresh the page.');
        showAlert('Failed to load MediaPipe: ' + error.message, 'danger');
    }
}

/**
 * Start webcam and get user media
 */
async function startCamera() {
    console.log('Starting camera...');

    try {
        const constraints = {
            video: {
                width: CONFIG.VIDEO_WIDTH,
                height: CONFIG.VIDEO_HEIGHT,
                facingMode: 'user'
            }
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        elements.webcam.srcObject = stream;

        // Wait for video to be ready
        await new Promise((resolve) => {
            elements.webcam.onloadedmetadata = () => {
                resolve();
            };
        });

        // Set canvas dimensions to match video
        elements.canvas.width = elements.webcam.videoWidth;
        elements.canvas.height = elements.webcam.videoHeight;

        webcamRunning = true;
        console.log('✓ Camera started successfully');
        updateStatus('Camera active. Position yourself to see full upper body.');

        return true;

    } catch (error) {
        console.error('Camera access error:', error);
        updateStatus('Camera access denied. Please allow camera permissions.');
        showAlert('Camera access denied: ' + error.message, 'danger');
        return false;
    }
}

/**
 * Start velocity tracking test
 */
async function startTest() {
    console.log('Starting velocity tracking test...');

    if (!webcamRunning) {
        const cameraStarted = await startCamera();
        if (!cameraStarted) return;
    }

    // Reset state
    resetState();

    testRunning = true;
    elements.startBtn.disabled = true;
    elements.stopBtn.disabled = false;
    updateStatus('Test running - Perform kettlebell swings');

    // Start processing frames
    processFrame();
}

/**
 * Stop velocity tracking test
 */
function stopTest() {
    console.log('Stopping test...');

    testRunning = false;
    elements.startBtn.disabled = false;
    elements.stopBtn.disabled = true;

    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }

    updateStatus('Test stopped');

    // Save results if we have data
    if (state.repCount > 0) {
        saveResults();
    }
}

/**
 * Reset test state
 */
function resetState() {
    state.previousPosition = null;
    state.previousTimestamp = null;
    state.velocityHistory = [];
    state.currentVelocity = 0;
    state.peakVelocity = 0;
    state.currentRepPeakVelocity = 0;
    state.repCount = 0;
    state.repPeakVelocities = [];
    state.isMovingUp = false;
    state.velocityPeakDetected = false;
    state.baseline = null;
    state.baselineCalculated = false;
    state.velocityDrop = 0;
    state.alert20Shown = false;
    state.alert25Shown = false;
    state.shoulderWidthPixels = null;
    state.pixelToMeterRatio = null;
    lastVideoTime = -1;

    updateUI();
    hideAlert();
    elements.currentTestResult.classList.add('hidden');
}

/**
 * Reset entire application
 */
function resetApp() {
    stopTest();
    resetState();
    elements.canvasCtx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
    updateStatus('Reset complete. Click Start Test to begin.');
    console.log('Application reset');
}

/**
 * Process each video frame for pose detection and velocity calculation
 */
function processFrame() {
    if (!testRunning) return;

    const timestamp = performance.now();

    // Only process if this is a new frame
    if (elements.webcam.currentTime !== lastVideoTime && poseLandmarker) {
        lastVideoTime = elements.webcam.currentTime;

        // Detect pose
        const results = poseLandmarker.detectForVideo(elements.webcam, timestamp);

        // Clear canvas
        elements.canvasCtx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);

        if (results.landmarks && results.landmarks.length > 0) {
            const landmarks = results.landmarks[0];

            // Draw skeleton overlay
            drawSkeleton(landmarks);

            // Calculate calibration on first detection
            if (!state.pixelToMeterRatio) {
                calibratePixelToMeter(landmarks);
            }

            // Track right wrist (landmark index 16)
            const rightWrist = landmarks[16];

            if (rightWrist && state.pixelToMeterRatio) {
                // Convert normalized coordinates to pixel coordinates
                const x = rightWrist.x * elements.canvas.width;
                const y = rightWrist.y * elements.canvas.height;

                // Calculate velocity
                if (state.previousPosition && state.previousTimestamp) {
                    const velocity = calculateVelocity(
                        state.previousPosition,
                        { x, y },
                        state.previousTimestamp,
                        timestamp
                    );

                    // Apply rolling average
                    state.velocityHistory.push(velocity);
                    if (state.velocityHistory.length > CONFIG.ROLLING_AVERAGE_FRAMES) {
                        state.velocityHistory.shift();
                    }

                    state.currentVelocity = state.velocityHistory.reduce((a, b) => a + b, 0) / state.velocityHistory.length;

                    // Update peak velocity for current test
                    if (state.currentVelocity > state.peakVelocity) {
                        state.peakVelocity = state.currentVelocity;
                    }

                    // Track peak for current rep
                    if (state.currentVelocity > state.currentRepPeakVelocity) {
                        state.currentRepPeakVelocity = state.currentVelocity;
                    }

                    // Detect reps
                    detectRep();

                    // Calculate baseline after enough reps
                    if (!state.baselineCalculated && state.repPeakVelocities.length >= CONFIG.BASELINE_REPS) {
                        calculateBaseline();
                    }

                    // Check threshold if baseline is set
                    if (state.baselineCalculated) {
                        checkThreshold();
                    }

                    // Update UI
                    updateUI();
                }

                // Store current position and timestamp
                state.previousPosition = { x, y };
                state.previousTimestamp = timestamp;

                // Draw wrist tracking point
                drawPoint(x, y, '#00ff88', 8);
            }

        } else {
            // No pose detected
            if (state.previousPosition) {
                updateStatus('⚠️ Pose lost - reposition yourself');
            }
        }
    }

    // Continue loop
    animationFrameId = requestAnimationFrame(processFrame);
}

/**
 * Calibrate pixel-to-meter conversion using shoulder width
 */
function calibratePixelToMeter(landmarks) {
    // Use shoulder landmarks (11 = left shoulder, 12 = right shoulder)
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];

    if (leftShoulder && rightShoulder) {
        const leftX = leftShoulder.x * elements.canvas.width;
        const leftY = leftShoulder.y * elements.canvas.height;
        const rightX = rightShoulder.x * elements.canvas.width;
        const rightY = rightShoulder.y * elements.canvas.height;

        state.shoulderWidthPixels = Math.sqrt(
            Math.pow(rightX - leftX, 2) + Math.pow(rightY - leftY, 2)
        );

        // Calculate ratio: meters per pixel
        state.pixelToMeterRatio = CONFIG.REFERENCE_SHOULDER_WIDTH / state.shoulderWidthPixels;

        console.log(`Calibrated: ${state.shoulderWidthPixels.toFixed(2)}px = ${CONFIG.REFERENCE_SHOULDER_WIDTH}m (ratio: ${state.pixelToMeterRatio.toFixed(6)})`);
    }
}

/**
 * Calculate velocity from position change
 */
function calculateVelocity(prevPos, currentPos, prevTime, currentTime) {
    // Calculate distance in pixels
    const deltaX = currentPos.x - prevPos.x;
    const deltaY = currentPos.y - prevPos.y;
    const distancePixels = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // Convert to meters
    const distanceMeters = distancePixels * state.pixelToMeterRatio;

    // Calculate time delta in seconds
    const timeDelta = (currentTime - prevTime) / 1000;

    // Calculate velocity (m/s)
    const velocity = timeDelta > 0 ? distanceMeters / timeDelta : 0;

    return velocity;
}

/**
 * Detect rep completion based on velocity peaks
 */
function detectRep() {
    const vel = state.currentVelocity;

    // Detect upward movement (acceleration phase)
    if (vel > CONFIG.VELOCITY_THRESHOLD_UP && !state.isMovingUp) {
        state.isMovingUp = true;
        state.velocityPeakDetected = false;
        console.log(`Rep ${state.repCount + 1}: Upward movement detected (${vel.toFixed(2)} m/s)`);
    }

    // Detect peak and downward movement (deceleration phase)
    if (state.isMovingUp && vel < CONFIG.VELOCITY_THRESHOLD_DOWN && !state.velocityPeakDetected) {
        state.velocityPeakDetected = true;
        state.isMovingUp = false;

        // Rep completed
        state.repCount++;
        state.repPeakVelocities.push(state.currentRepPeakVelocity);

        console.log(`✓ Rep ${state.repCount} completed - Peak velocity: ${state.currentRepPeakVelocity.toFixed(2)} m/s`);

        // Reset current rep peak
        state.currentRepPeakVelocity = 0;
    }
}

/**
 * Calculate baseline from first N reps
 */
function calculateBaseline() {
    const baselineReps = state.repPeakVelocities.slice(0, CONFIG.BASELINE_REPS);
    state.baseline = baselineReps.reduce((a, b) => a + b, 0) / baselineReps.length;
    state.baselineCalculated = true;

    console.log(`✓ Baseline calculated: ${state.baseline.toFixed(2)} m/s (from ${CONFIG.BASELINE_REPS} reps)`);
    updateStatus(`Baseline set: ${state.baseline.toFixed(2)} m/s - Continue swings`);
}

/**
 * Check velocity drop threshold
 */
function checkThreshold() {
    if (!state.baselineCalculated || state.repPeakVelocities.length === 0) return;

    // Get most recent rep peak velocity
    const latestPeakVelocity = state.repPeakVelocities[state.repPeakVelocities.length - 1];

    // Calculate velocity drop percentage
    state.velocityDrop = ((state.baseline - latestPeakVelocity) / state.baseline) * 100;

    // Clamp to 0-100
    state.velocityDrop = Math.max(0, Math.min(100, state.velocityDrop));

    // Check thresholds
    if (state.velocityDrop >= CONFIG.THRESHOLD_CRITICAL && !state.alert25Shown) {
        showAlert('🛑 STOP TEST: 25% velocity drop detected! Anaerobic threshold reached.', 'danger');
        state.alert25Shown = true;
        updateStatus('⛔ Stop recommended - 25% drop');
        console.warn(`CRITICAL: 25% velocity drop threshold reached (${state.velocityDrop.toFixed(1)}%)`);
    } else if (state.velocityDrop >= CONFIG.THRESHOLD_WARNING && !state.alert20Shown) {
        showAlert('⚠️ WARNING: 20% velocity drop detected! Approaching anaerobic threshold.', 'warning');
        state.alert20Shown = true;
        updateStatus('⚠️ Warning - 20% drop detected');
        console.warn(`WARNING: 20% velocity drop threshold reached (${state.velocityDrop.toFixed(1)}%)`);
    }
}

/**
 * Draw skeleton overlay on canvas
 */
function drawSkeleton(landmarks) {
    const ctx = elements.canvasCtx;

    // Define pose connections
    const connections = [
        [11, 12], // shoulders
        [11, 13], // left arm
        [13, 15], // left forearm
        [12, 14], // right arm
        [14, 16], // right forearm
        [11, 23], // left torso
        [12, 24], // right torso
        [23, 24], // hips
    ];

    // Draw connections
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.5)';
    ctx.lineWidth = 3;

    connections.forEach(([start, end]) => {
        const startLandmark = landmarks[start];
        const endLandmark = landmarks[end];

        if (startLandmark && endLandmark) {
            ctx.beginPath();
            ctx.moveTo(startLandmark.x * elements.canvas.width, startLandmark.y * elements.canvas.height);
            ctx.lineTo(endLandmark.x * elements.canvas.width, endLandmark.y * elements.canvas.height);
            ctx.stroke();
        }
    });

    // Draw key landmarks
    [11, 12, 13, 14, 15, 16].forEach(index => {
        const landmark = landmarks[index];
        if (landmark) {
            drawPoint(
                landmark.x * elements.canvas.width,
                landmark.y * elements.canvas.height,
                'rgba(255, 255, 255, 0.8)',
                5
            );
        }
    });
}

/**
 * Draw a point on canvas
 */
function drawPoint(x, y, color, radius) {
    const ctx = elements.canvasCtx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
}

/**
 * Update all UI elements
 */
function updateUI() {
    // Update velocity displays
    elements.currentVelocity.textContent = state.currentVelocity.toFixed(2);
    elements.peakVelocity.textContent = state.peakVelocity.toFixed(2);
    elements.baselineVelocity.textContent = state.baselineCalculated
        ? state.baseline.toFixed(2)
        : '--';
    elements.velocityDrop.textContent = state.velocityDrop.toFixed(0);
    elements.repCount.textContent = state.repCount;

    // Update status indicator and color
    updateStatusIndicator();
}

/**
 * Update status indicator with color coding
 */
function updateStatusIndicator() {
    const drop = state.velocityDrop;
    let status = 'Optimal';
    let color = 'status-green';
    let barWidth = drop;
    let barColor = 'var(--status-green)';

    if (drop >= CONFIG.THRESHOLD_CRITICAL) {
        status = 'STOP';
        color = 'status-red';
        barColor = 'var(--status-red)';
    } else if (drop >= CONFIG.THRESHOLD_WARNING) {
        status = 'Warning';
        color = 'status-orange';
        barColor = 'var(--status-orange)';
    } else if (drop >= 15) {
        status = 'Caution';
        color = 'status-yellow';
        barColor = 'var(--status-yellow)';
    }

    if (!state.baselineCalculated) {
        status = 'Calibrating';
        color = 'status-yellow';
        barWidth = (state.repPeakVelocities.length / CONFIG.BASELINE_REPS) * 100;
        barColor = 'var(--accent-success)';
    }

    elements.statusIndicator.textContent = status;
    elements.statusIndicator.className = 'metric-value status-indicator ' + color;
    elements.statusBarFill.style.width = barWidth + '%';
    elements.statusBarFill.style.backgroundColor = barColor;
}

/**
 * Update status text
 */
function updateStatus(message) {
    elements.statusText.textContent = message;
}

/**
 * Show alert message
 */
function showAlert(message, type = 'warning') {
    elements.alertText.textContent = message;
    elements.alertBox.className = 'alert-box ' + type;
    elements.alertBox.classList.remove('hidden');
}

/**
 * Hide alert message
 */
function hideAlert() {
    elements.alertBox.classList.add('hidden');
}

/**
 * Save test results to localStorage
 */
function saveResults() {
    const result = {
        date: new Date().toISOString(),
        timestamp: Date.now(),
        baseline: state.baseline,
        finalVelocity: state.repPeakVelocities[state.repPeakVelocities.length - 1],
        peakVelocity: state.peakVelocity,
        totalReps: state.repCount,
        maxVelocityDrop: state.velocityDrop,
        repPeakVelocities: state.repPeakVelocities
    };

    // Get existing results
    let results = [];
    try {
        const stored = localStorage.getItem('kbVelocityResults');
        if (stored) {
            results = JSON.parse(stored);
        }
    } catch (error) {
        console.error('Error reading localStorage:', error);
    }

    // Add new result
    results.unshift(result);

    // Keep only last 10 results
    results = results.slice(0, 10);

    // Save back to localStorage
    try {
        localStorage.setItem('kbVelocityResults', JSON.stringify(results));
        console.log('✓ Test results saved to localStorage');
    } catch (error) {
        console.error('Error saving to localStorage:', error);
    }

    // Display current result
    displayCurrentResult(result);

    // Load and display all results
    loadSavedResults();
}

/**
 * Display current test result
 */
function displayCurrentResult(result) {
    const formattedDate = new Date(result.date).toLocaleString();

    elements.currentTestDetails.innerHTML = `
        <div class="result-item">
            <div class="result-item-label">Date</div>
            <div class="result-item-value">${formattedDate}</div>
        </div>
        <div class="result-item">
            <div class="result-item-label">Total Reps</div>
            <div class="result-item-value">${result.totalReps}</div>
        </div>
        <div class="result-item">
            <div class="result-item-label">Baseline Velocity</div>
            <div class="result-item-value">${result.baseline.toFixed(2)} m/s</div>
        </div>
        <div class="result-item">
            <div class="result-item-label">Peak Velocity</div>
            <div class="result-item-value">${result.peakVelocity.toFixed(2)} m/s</div>
        </div>
        <div class="result-item">
            <div class="result-item-label">Final Velocity</div>
            <div class="result-item-value">${result.finalVelocity.toFixed(2)} m/s</div>
        </div>
        <div class="result-item">
            <div class="result-item-label">Max Velocity Drop</div>
            <div class="result-item-value">${result.maxVelocityDrop.toFixed(1)}%</div>
        </div>
    `;

    elements.currentTestResult.classList.remove('hidden');
}

/**
 * Load and display saved results from localStorage
 */
function loadSavedResults() {
    try {
        const stored = localStorage.getItem('kbVelocityResults');
        if (!stored) return;

        const results = JSON.parse(stored);

        // Skip first result (current test, already displayed)
        const previousResults = results.slice(1);

        if (previousResults.length === 0) {
            elements.savedResults.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No previous test results</p>';
            return;
        }

        elements.savedResults.innerHTML = '<h3 style="margin-bottom: 1rem; color: var(--text-secondary);">Previous Tests</h3>';

        previousResults.forEach((result, index) => {
            const formattedDate = new Date(result.date).toLocaleString();

            const resultCard = document.createElement('div');
            resultCard.className = 'result-card';
            resultCard.innerHTML = `
                <h3>Test ${index + 2}</h3>
                <div class="result-details">
                    <div class="result-item">
                        <div class="result-item-label">Date</div>
                        <div class="result-item-value">${formattedDate}</div>
                    </div>
                    <div class="result-item">
                        <div class="result-item-label">Total Reps</div>
                        <div class="result-item-value">${result.totalReps}</div>
                    </div>
                    <div class="result-item">
                        <div class="result-item-label">Baseline</div>
                        <div class="result-item-value">${result.baseline.toFixed(2)} m/s</div>
                    </div>
                    <div class="result-item">
                        <div class="result-item-label">Max Drop</div>
                        <div class="result-item-value">${result.maxVelocityDrop.toFixed(1)}%</div>
                    </div>
                </div>
            `;

            elements.savedResults.appendChild(resultCard);
        });

    } catch (error) {
        console.error('Error loading saved results:', error);
    }
}

/**
 * Initialize application
 */
async function initialize() {
    console.log('🏋️ KB Velocity Tracker - Initializing...');

    // Event listeners
    elements.startBtn.addEventListener('click', startTest);
    elements.stopBtn.addEventListener('click', stopTest);
    elements.resetBtn.addEventListener('click', resetApp);

    // Initialize MediaPipe
    await initializeMediaPipe();

    // Load saved results
    loadSavedResults();

    console.log('✓ Application initialized successfully');
}

// Start application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
} else {
    initialize();
}
