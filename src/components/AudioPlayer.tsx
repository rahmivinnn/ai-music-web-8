import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Download } from 'lucide-react';

interface AudioPlayerProps {
  src: string;
  title: string;
  isPlaying?: boolean;
  onPlayPause?: (playing: boolean) => void;
  className?: string;
  maxDuration?: number; // Maximum duration in seconds
  buttonClassName?: string;
  progressBarClassName?: string;
  showWaveformVisualizer?: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({
  src,
  title,
  isPlaying = false,
  onPlayPause,
  className = '',
  maxDuration,
  buttonClassName = '',
  progressBarClassName = '',
  showWaveformVisualizer = false
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => {
      const currentTime = audio.currentTime;
      setCurrentTime(currentTime);
      
      // Check if we've reached the max duration limit
      if (maxDuration && currentTime >= maxDuration) {
        audio.pause();
        setPlaying(false);
        onPlayPause?.(false);
      }
    };
    
    const updateDuration = () => {
      const actualDuration = audio.duration;
      const effectiveDuration = maxDuration ? maxDuration : actualDuration;
      setDuration(effectiveDuration);
    };

    const handleEnded = () => {
      setPlaying(false);
      onPlayPause?.(false);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [src, maxDuration, onPlayPause]);

  // Reset when src changes
  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    onPlayPause?.(false);
  }, [src, onPlayPause]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (playing) {
        audio.pause();
        setPlaying(false);
        onPlayPause?.(false);
      } else {
        await audio.play();
        setPlaying(true);
        onPlayPause?.(true);
      }
    } catch (error) {
      console.error('Audio playback error:', error);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const newTime = (parseFloat(e.target.value) / 100) * duration;
    const clampedTime = maxDuration ? Math.min(newTime, maxDuration) : newTime;
    audio.currentTime = clampedTime;
    setCurrentTime(clampedTime);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value) / 100;
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
      setMuted(newVolume === 0);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      const newMuted = !muted;
      audioRef.current.muted = newMuted;
      setMuted(newMuted);
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = `${title}.ogg`;
    a.click();
  };

  const formatTime = (time: number) => {
    if (!isFinite(time) || isNaN(time) || time < 0) {
      return '0:00';
    }
    
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`bg-dark-800 rounded-lg p-4 border border-dark-700 ${className}`}>
      <audio ref={audioRef} src={src} preload="metadata" />
      
      <div className="flex items-center space-x-4">
        {/* Play/Pause Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={togglePlay}
          className={`w-12 h-12 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-full flex items-center justify-center text-white shadow-lg hover:shadow-cyan-500/25 ${buttonClassName}`}
        >
          {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
        </motion.button>

        {/* Track Info */}
        <div className="flex-1 min-w-0">
          <h4 className="text-white font-medium truncate">{title}</h4>
          <p className="text-sm text-gray-400">
            {formatTime(currentTime)} / {formatTime(duration)}
          </p>
          
          {/* Progress Bar */}
          <div className="mt-2 relative">
            <div className="w-full bg-dark-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-cyan-500 to-cyan-600 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={handleSeek}
              className="absolute top-0 left-0 w-full h-2 opacity-0 cursor-pointer"
            />
          </div>
        </div>

        {/* Volume and Download Controls */}
        <div className="flex items-center space-x-2">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleMute}
            className="text-gray-400 hover:text-white transition-colors"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </motion.button>
          
          <input
            type="range"
            min="0"
            max="100"
            value={muted ? 0 : volume * 100}
            onChange={handleVolumeChange}
            className="w-20 h-2 bg-dark-700 rounded-lg appearance-none cursor-pointer"
          />
          
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleDownload}
            className="text-gray-400 hover:text-white transition-colors"
            title="Download Audio"
          >
            <Download className="w-5 h-5" />
          </motion.button>
        </div>
      </div>
      
      {showWaveformVisualizer && <SimpleWaveform audioRef={audioRef} src={src} />}
    </div>
  );
};

// Simple Waveform Component (no AudioContext to avoid CORS issues)
const SimpleWaveform: React.FC<{ audioRef: React.RefObject<HTMLAudioElement>; src: string }> = ({ audioRef, src }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Simple animated bars without AudioContext
    let animationId: number;
    
    const drawBars = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#06b6d4';
      
      const barCount = 32;
      const barWidth = canvas.width / barCount;
      
      for (let i = 0; i < barCount; i++) {
        const height = Math.random() * canvas.height * 0.8 + 10;
        const x = i * barWidth;
        const y = (canvas.height - height) / 2;
        
        ctx.fillRect(x + 1, y, barWidth - 2, height);
      }
      
      animationId = requestAnimationFrame(drawBars);
    };
    
    // Only animate when audio is playing
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      drawBars();
    } else {
      // Static bars when not playing
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#374151';
      const barCount = 32;
      const barWidth = canvas.width / barCount;
      
      for (let i = 0; i < barCount; i++) {
        const height = 20;
        const x = i * barWidth;
        const y = (canvas.height - height) / 2;
        
        ctx.fillRect(x + 1, y, barWidth - 2, height);
      }
    }
    
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [audioRef, src]);

  return (
    <div className="w-full flex justify-center mt-4">
      <canvas ref={canvasRef} width={320} height={60} className="w-full max-w-lg h-16 bg-transparent rounded" />
    </div>
  );
};

export default AudioPlayer;