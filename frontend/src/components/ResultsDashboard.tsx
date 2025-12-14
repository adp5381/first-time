import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Dot } from 'recharts';
import { AnalysisResult } from '../types';

interface ResultsDashboardProps {
  result: AnalysisResult;
  onReset: () => void;
}

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const getMovementLabel = (movementType: string): string => {
  const labels: Record<string, string> = {
    snatch_left: 'Snatch Left',
    snatch_right: 'Snatch Right',
    swing_left: 'Swing Left',
    swing_right: 'Swing Right',
    two_arm_swing: 'Two-Arm Swing',
  };
  return labels[movementType] || movementType;
};

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ result, onReset }) => {
  const chartData = result.repMetrics.map((rep) => ({
    rep: rep.repIndex + 1,
    speed: rep.peakSpeed,
    isANT: rep.repIndex === result.antRepIndex,
  }));

  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.isANT) {
      return (
        <circle
          cx={cx}
          cy={cy}
          r={6}
          fill="#722F37"
          stroke="#fff"
          strokeWidth={2}
        />
      );
    }
    return null;
  };

  const getANTExplanation = (): string => {
    if (!result.antReached) {
      return `No anaerobic threshold detected in this set. Your speed remained consistent throughout all ${result.totalValidReps} reps, indicating you stayed aerobic. Consider adding more reps or increasing intensity to find your ANT.`;
    }

    const movementLabel = getMovementLabel(result.movementType);
    const repNum = (result.antRepIndex ?? 0) + 1;
    const timeStamp = formatTime(result.antTimestampSeconds ?? 0);
    const dropPercent = result.dropPercentAtANT?.toFixed(1);

    return `Your ${movementLabel} anaerobic threshold occurred on rep ${repNum} at ${timeStamp} into the set, when rep speed dropped ${dropPercent}% from your early-set baseline. This is the point where you transitioned from aerobic to anaerobic metabolism.`;
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="card">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-100">Analysis Results</h1>
            <p className="text-gray-400 mt-1">{getMovementLabel(result.movementType)}</p>
          </div>
          <button onClick={onReset} className="btn-secondary">
            New Analysis
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-dark-700 rounded-lg p-4">
            <p className="text-gray-400 text-sm font-semibold">Total Valid Reps</p>
            <p className="text-3xl font-bold text-gray-100 mt-1">{result.totalValidReps}</p>
          </div>

          <div className="bg-dark-700 rounded-lg p-4">
            <p className="text-gray-400 text-sm font-semibold">Set Duration</p>
            <p className="text-3xl font-bold text-gray-100 mt-1">
              {formatTime(result.videoDurationSeconds)}
            </p>
          </div>

          <div className={`rounded-lg p-4 ${result.antReached ? 'bg-primary bg-opacity-20 border border-primary' : 'bg-dark-700'}`}>
            <p className="text-gray-400 text-sm font-semibold">ANT Rep</p>
            <p className="text-3xl font-bold text-gray-100 mt-1">
              {result.antReached ? `#${(result.antRepIndex ?? 0) + 1}` : 'N/A'}
            </p>
          </div>

          <div className={`rounded-lg p-4 ${result.antReached ? 'bg-primary bg-opacity-20 border border-primary' : 'bg-dark-700'}`}>
            <p className="text-gray-400 text-sm font-semibold">ANT Time</p>
            <p className="text-3xl font-bold text-gray-100 mt-1">
              {result.antReached && result.antTimestampSeconds
                ? formatTime(result.antTimestampSeconds)
                : 'N/A'}
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold text-gray-100 mb-4">Speed Profile</h2>
        <div className="bg-dark-900 rounded-lg p-4">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis
                dataKey="rep"
                stroke="#6b7280"
                label={{ value: 'Rep Number', position: 'insideBottom', offset: -5, fill: '#9ca3af' }}
              />
              <YAxis
                stroke="#6b7280"
                label={{ value: 'Speed', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1a1a',
                  border: '1px solid #2a2a2a',
                  borderRadius: '8px',
                  color: '#f3f4f6',
                }}
                labelStyle={{ color: '#9ca3af' }}
              />
              {result.antReached && result.antRepIndex !== null && (
                <ReferenceLine
                  x={(result.antRepIndex ?? 0) + 1}
                  stroke="#722F37"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  label={{ value: 'ANT', position: 'top', fill: '#722F37', fontWeight: 'bold' }}
                />
              )}
              <Line
                type="monotone"
                dataKey="speed"
                stroke="#8a3a43"
                strokeWidth={2}
                dot={<CustomDot />}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold text-gray-100 mb-4">What This Means</h2>
        <div className="bg-dark-900 rounded-lg p-6">
          <p className="text-gray-300 leading-relaxed">{getANTExplanation()}</p>

          {result.antReached && (
            <div className="mt-6 pt-6 border-t border-dark-600">
              <p className="text-sm font-semibold text-gray-400 mb-3">Training Recommendations:</p>
              <ul className="space-y-2 text-sm text-gray-400">
                <li className="flex items-start">
                  <span className="text-primary mr-2">•</span>
                  <span>
                    For aerobic conditioning, keep sets at or below {(result.antRepIndex ?? 0) + 1} reps
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="text-primary mr-2">•</span>
                  <span>
                    For anaerobic/strength-endurance work, push beyond rep {(result.antRepIndex ?? 0) + 1}
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="text-primary mr-2">•</span>
                  <span>
                    Track changes in ANT over time to measure conditioning improvements
                  </span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold text-gray-100 mb-4">Rep-by-Rep Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-600">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Rep</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Time</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Duration</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Speed</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {result.repMetrics.map((rep) => (
                <tr
                  key={rep.repIndex}
                  className={`border-b border-dark-700 ${
                    rep.repIndex === result.antRepIndex ? 'bg-primary bg-opacity-10' : ''
                  }`}
                >
                  <td className="py-3 px-4 text-gray-300 font-medium">
                    {rep.repIndex + 1}
                    {rep.repIndex === result.antRepIndex && (
                      <span className="ml-2 text-xs bg-primary text-white px-2 py-1 rounded">ANT</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-gray-400">{formatTime(rep.startTime)}</td>
                  <td className="py-3 px-4 text-gray-400">{rep.duration.toFixed(2)}s</td>
                  <td className="py-3 px-4 text-gray-400">{rep.peakSpeed.toFixed(3)}</td>
                  <td className="py-3 px-4">
                    {rep.isBelowThreshold ? (
                      <span className="text-red-400 text-xs">Below threshold</span>
                    ) : (
                      <span className="text-green-400 text-xs">Above threshold</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card bg-dark-700">
        <details className="cursor-pointer">
          <summary className="font-semibold text-gray-300">Processing Diagnostics</summary>
          <div className="mt-4 space-y-2 text-sm text-gray-400">
            <p>Frames processed: {result.diagnostics.framesProcessed}</p>
            <p>Processing FPS: {result.diagnostics.fps.toFixed(1)}</p>
            <p>Invalid reps filtered: {result.diagnostics.invalidRepsFiltered}</p>
            <p>Processing time: {result.diagnostics.processingTimeSeconds.toFixed(1)}s</p>
          </div>
        </details>
      </div>
    </div>
  );
};
