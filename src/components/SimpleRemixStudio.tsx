import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, Download, Loader, Music, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AudioPlayer from './AudioPlayer';

interface RemixResponse {
  success: boolean;
  job_id: string;
  sonauto_task_id: string;
  message: string;
}

interface JobResponse {
  id: string;
  app: string;
  name: string;
  status: 'QUEUED' | 'STARTED' | 'SUCCEEDED' | 'FAILED';
  result?: {
    result: string;
  };
  error?: string | null;
  createdAt: string;
  startedAt: string;
  completedAt: string;
}

const SimpleRemixStudio: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [jobId, setJobId] = useState<string | null>(null);
  const [remixResult, setRemixResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // API configuration
  const remixApiBaseUrl = import.meta.env.VITE_REMIX_API_BASE_URL || 'https://besuno-music-api.fly.dev';
  const musicAiApiKey = import.meta.env.VITE_MUSIC_AI_API_KEY;
  const sonautoApiKey = import.meta.env.VITE_SONAUTO_API_KEY;

  // Cleanup preview URL when component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Validate audio file
  const validateAudioFile = (file: File): { valid: boolean; error?: string } => {
    const validTypes = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/ogg'];
    const maxSize = 32 * 1024 * 1024; // 32MB

    if (!validTypes.includes(file.type)) {
      return { valid: false, error: 'Please select a valid audio file (MP3, WAV, OGG)' };
    }

    if (file.size > maxSize) {
      return { valid: false, error: 'File size must be less than 32MB' };
    }

    return { valid: true };
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validation = validateAudioFile(file);
      if (!validation.valid) {
        toast.error(validation.error || 'Invalid file');
        return;
      }
      setSelectedFile(file);
      setError(null);
      
      // Create preview URL for audio player
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  // Create remix
  const createRemix = async (): Promise<string> => {
    if (!selectedFile || !prompt.trim()) {
      throw new Error('Please provide both audio file and prompt');
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('prompt', prompt.trim());

    const headers: Record<string, string> = {};
    if (musicAiApiKey) {
      headers['Authorization'] = `Bearer ${musicAiApiKey}`;
    }
    if (sonautoApiKey) {
      headers['X-API-Key'] = sonautoApiKey;
    }

    const response = await fetch(`${remixApiBaseUrl}/remix`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const data: RemixResponse = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to create remix');
    }

    return data.job_id;
  };

  // Get job status
  const getJobStatus = async (jobId: string): Promise<JobResponse> => {
    const headers: Record<string, string> = {};
    if (musicAiApiKey) {
      headers['Authorization'] = `Bearer ${musicAiApiKey}`;
    }
    if (sonautoApiKey) {
      headers['X-API-Key'] = sonautoApiKey;
    }

    const response = await fetch(`${remixApiBaseUrl}/musicai/job/${jobId}`, {
      headers
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  };

  // Poll job status
  const pollJobStatus = async (jobId: string): Promise<string> => {
    const startTime = Date.now();
    const maxWaitTime = 10 * 60 * 1000; // 5 minutes

    while (Date.now() - startTime < maxWaitTime) {
      try {
        const job = await getJobStatus(jobId);
        
        if (job.status === 'SUCCEEDED') {
          if (job.result?.result) {
            return job.result.result;
          }
          throw new Error('Remix completed but no result URL found');
        }
        
        if (job.status === 'FAILED') {
          throw new Error(job.error || 'Remix failed');
        }
        
        // Update progress based on status
        if (job.status === 'QUEUED') {
          setProgress(25);
        } else if (job.status === 'STARTED') {
          setProgress(50);
        }
        
        // Wait 10 seconds before next poll
        await new Promise(resolve => setTimeout(resolve, 10000));
      } catch (error) {
        console.error('Error polling job status:', error);
        await new Promise(resolve => setTimeout(resolve, 10000));
      }
    }
    
    throw new Error('Remix timeout - please try again');
  };

  // Handle remix generation
  const handleGenerateRemix = async () => {
    if (!selectedFile || !prompt.trim()) {
      toast.error('Please provide both audio file and prompt');
      return;
    }

    setIsLoading(true);
    setProgress(0);
    setError(null);
    setRemixResult(null);

    try {
      // Create remix job
      setProgress(10);
      const newJobId = await createRemix();
      setJobId(newJobId);
      
      toast.success('Remix job created! Processing...');
      
      // Poll for result
      setProgress(25);
      const resultUrl = await pollJobStatus(newJobId);
      
      setProgress(100);
      setRemixResult(resultUrl);
      toast.success('Remix completed successfully!');
      
    } catch (error: unknown) {
      console.error('Remix failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset form
  const handleReset = () => {
    setPrompt('');
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setIsLoading(false);
    setProgress(0);
    setJobId(null);
    setRemixResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-950 via-dark-900 to-dark-850 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-4">
            AI Music <span className="text-purple-400">Remix Studio</span>
          </h1>
          <p className="text-gray-400 text-lg">
            Transform your music with AI-powered remixing
          </p>
        </motion.div>

        {/* Main Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700 p-8 mb-6"
        >
          {/* File Upload */}
          <div className="mb-6">
            <label className="block text-white font-semibold mb-3">
              Upload Audio File
            </label>
            <div className="relative">
              <input
                type="file"
                accept="audio/mp3,audio/wav,audio/ogg,audio/mpeg"
                onChange={handleFileSelect}
                className="hidden"
                id="audio-upload"
                disabled={isLoading}
              />
              <label
                htmlFor="audio-upload"
                className={`
                  flex items-center justify-center w-full h-32 
                  border-2 border-dashed rounded-lg cursor-pointer
                  transition-all duration-300
                  ${selectedFile 
                    ? 'border-purple-500 bg-purple-500/10' 
                    : 'border-gray-600 hover:border-purple-500 bg-dark-700/50'
                  }
                  ${isLoading ? 'pointer-events-none opacity-50' : ''}
                `}
              >
                <div className="text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                  {selectedFile ? (
                    <div>
                      <p className="text-purple-400 font-medium">{selectedFile.name}</p>
                      <p className="text-gray-400 text-sm">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-300 mb-1">Click to upload audio file</p>
                      <p className="text-gray-500 text-sm">MP3, WAV, OGG (max 32MB)</p>
                    </div>
                  )}
                </div>
              </label>
            </div>
          </div>

          {/* Audio Preview */}
          {selectedFile && previewUrl && (
            <div className="mb-6">
              <label className="block text-white font-semibold mb-3">
                Audio Preview
              </label>
              <AudioPlayer
                src={previewUrl}
                title={selectedFile.name}
                showWaveformVisualizer={true}
                className="bg-dark-700/50"
              />
            </div>
          )}

          {/* Prompt Input */}
          <div className="mb-6">
            <label className="block text-white font-semibold mb-3">
              Remix Prompt
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe how you want to remix this audio... (e.g., 'Make it more upbeat with heavy bass and electronic elements')"
              rows={4}
              disabled={isLoading}
              className="w-full px-4 py-3 bg-dark-700 border border-dark-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
            />
            <p className="text-gray-500 text-sm mt-2">
              Be specific about the style, genre, mood, or effects you want
            </p>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerateRemix}
            disabled={!selectedFile || !prompt.trim() || isLoading}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-lg transition-all duration-300 flex items-center justify-center space-x-3"
          >
            {isLoading ? (
              <>
                <Loader className="animate-spin h-5 w-5" />
                <span>Generating Remix...</span>
              </>
            ) : (
              <>
                <Music className="h-5 w-5" />
                <span>Generate Remix</span>
              </>
            )}
          </button>
        </motion.div>

        {/* Progress Bar */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-dark-800/50 backdrop-blur-sm rounded-xl border border-dark-700 p-6 mb-6"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-white font-medium">Processing Remix</span>
              <span className="text-purple-400">{progress}%</span>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-3">
              <motion.div
                className="bg-gradient-to-r from-purple-600 to-pink-600 h-3 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            {jobId && (
              <p className="text-gray-400 text-sm mt-2">
                Job ID: {jobId}
              </p>
            )}
          </motion.div>
        )}

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-900/20 border border-red-600/50 rounded-xl p-6 mb-6"
          >
            <div className="flex items-center space-x-3">
              <AlertCircle className="h-6 w-6 text-red-400" />
              <div>
                <h3 className="text-red-400 font-medium">Error</h3>
                <p className="text-red-300">{error}</p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              Try Again
            </button>
          </motion.div>
        )}

        {/* Result Display */}
        {remixResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-green-900/20 border border-green-600/50 rounded-xl p-6 mb-6"
          >
            <div className="flex items-center space-x-3 mb-4">
              <CheckCircle className="h-6 w-6 text-green-400" />
              <h3 className="text-green-400 font-medium text-lg">Remix Complete!</h3>
            </div>
            
            {/* Audio Player */}
            <div className="mb-4">
              <AudioPlayer
                src={remixResult}
                title="Remix Result"
                showWaveformVisualizer={true}
                className="bg-dark-700/50"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <a
                href={remixResult}
                download
                className="flex items-center space-x-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                <Download className="h-5 w-5" />
                <span>Download</span>
              </a>
              <button
                onClick={handleReset}
                className="px-6 py-3 bg-dark-600 hover:bg-dark-500 text-white rounded-lg transition-colors"
              >
                Create New Remix
              </button>
            </div>
          </motion.div>
        )}

        {/* Instructions */}
        {!isLoading && !remixResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-dark-800/30 backdrop-blur-sm rounded-xl border border-dark-700 p-6"
          >
            <h3 className="text-white font-semibold mb-4">How to Use</h3>
            <div className="space-y-3 text-gray-300">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">1</div>
                <p>Upload your audio file (MP3, WAV, or OGG format, max 32MB)</p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">2</div>
                <p>Describe how you want to remix the audio</p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">3</div>
                <p>Click "Generate Remix" and wait for processing to complete</p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">4</div>
                <p>Listen to your remix and download when ready</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default SimpleRemixStudio;
