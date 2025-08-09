import { useState } from 'react';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import AudioPlayer from './AudioPlayer';
import { musicGenerationService } from '../services/musicGenerationService';

const TextToSong: React.FC = () => {
  const { addTrack, user } = useStore();
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState('EDM');
  const [mood, setMood] = useState('Energetic');
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSubModal, setShowSubModal] = useState(false);
  
  const isWordLimitExceeded = (text: string): boolean => {
    const wordCount = text.trim().split(/\s+/).length;
    return wordCount > 100;
  };

  // Smart Prompt Examples - EDM Focus
  const smartPrompts = [
    "Heavy EDM drop with jedag-jedug bass and aggressive synths",
    "Futuristic EDM anthem with pounding kicks and laser effects",
    "Epic EDM build-up with massive risers and explosive drops",
    "Dark EDM track with deep sub-bass and industrial sounds",
    "Uplifting EDM with euphoric melodies and powerful bass",
    "Progressive EDM with evolving synths and punchy drums",
    "Tropical EDM with summer vibes and heavy bass drops",
    "Melodic EDM with emotional leads and thumping kicks",
    "Hardstyle EDM with distorted kicks and aggressive energy",
    "Trance EDM with long builds and massive breakdowns",
    "House EDM with groovy basslines and club-ready beats",
    "Dubstep EDM with wobbly bass and heavy drops",
    "Future bass EDM with vocal chops and melodic drops",
    "Trap EDM with 808s and hi-hat rolls",
    "Electro EDM with robotic sounds and heavy kicks",
    "Big room EDM with festival energy and massive drops"
  ];

  // Generate Music using API service
  const handleGenerateTrack = async () => {
    setError(null);
    setAudioUrl(null);
    
    if (!prompt.trim()) {
      toast.error('Please enter a description for your song');
      return;
    }
    
    if (isWordLimitExceeded(prompt)) {
      toast.error('Please keep your description under 100 words');
      return;
    }
    
    setIsLoading(true);
    setProgress(0);
    
    try {
      const audioUrl = await musicGenerationService.generateMusicWithPolling(
        { prompt },
        (progress) => {
          setProgress(progress);
        }
      );
      
      setAudioUrl(audioUrl);
      toast.success('Music generated successfully!');
      
      // Add to store with generated track info
      if (addTrack) {
        const newTrack = {
          id: uuidv4(),
          name: `Generated Track - ${new Date().toLocaleTimeString()}`,
          inputUrl: '',
          outputUrl: audioUrl,
          prompt: prompt,
          genre: genre,
          status: 'completed' as const,
          createdAt: new Date(),
          duration: 120, // Default duration
          bpm: 120,
          style: mood,
          userId: 'demo-user',
          userName: 'Demo User',
          isPublic: false,
          likes: 0,
          downloads: 0
        };
        addTrack(newTrack);
      }
      
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate music';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-dark-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-3xl font-bold mb-6 text-center text-white">Text to Song Generator</h1>
        <div className="space-y-6">
          {/* Prompt Input */}
          <div>
            <label className="block text-sm font-medium mb-2 text-white">Describe your song</label>
            <div className="mb-4">
              <div className="font-bold text-white mb-2">Smart Prompt</div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {smartPrompts.map((p, i) => (
                  <button
                    key={i}
                    className="px-3 py-1 bg-cyan-700 text-white rounded hover:bg-cyan-500 text-xs"
                    onClick={() => setPrompt(p)}
                    type="button"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Heavy EDM drop with jedag-jedug bass and aggressive synths..."
                className="w-full bg-dark-700 border border-dark-600 rounded-lg p-4 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent min-h-[120px] pr-12"
                disabled={isLoading}
              />
              <button
                onClick={() => setPrompt('')}
                className="absolute right-3 top-3 p-1 rounded-full bg-dark-600 hover:bg-dark-500 text-gray-400 hover:text-white transition-colors"
                disabled={isLoading}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <div className="text-xs text-gray-400 mt-1">
              {prompt.length > 0 && (
                <span className={isWordLimitExceeded(prompt) ? 'text-red-400' : ''}>
                  {prompt.trim().split(/\s+/).length} words
                </span>
              )}
            </div>
          </div>

          {/* EDM Only Info */}
          <div className="bg-gradient-to-r from-cyan-900/50 to-blue-900/50 border border-cyan-500/30 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-cyan-500/20 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-semibold">Premium EDM Generation</h3>
                <p className="text-cyan-200 text-sm">Generate professional EDM tracks with jedag-jedug bass and premium mastering</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {isLoading && (
            <div className="mt-6">
              <div className="flex justify-between text-sm mb-1 text-white">
                <span>Generating your track...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-dark-700 rounded-full h-2.5">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}
          {error && (
            <div className="text-red-400 text-sm mt-2">{error}</div>
          )}

          {/* Info Box */}
          <div className="bg-dark-700/50 border border-dark-600 rounded-lg p-4 text-sm text-gray-300">
            <div className="flex items-start space-x-3">
              <svg className="w-5 h-5 mt-0.5 text-cyan-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="font-medium text-white mb-1">Premium EDM Generation</p>
                <p className="text-sm">Describe your EDM track with jedag-jedug bass, aggressive synths, and heavy drops. Our AI creates professional EDM with premium mastering.</p>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={() => {
              if (user?.credits === 0) {
                setShowSubModal(true);
                return;
              }
              handleGenerateTrack();
            }}
            disabled={user?.credits === 0 || isLoading}
            className={`w-full py-3 rounded-lg bg-cyan-400 text-white font-bold text-lg shadow-lg hover:bg-cyan-300 transition-all ${user?.credits === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isLoading ? 'Generating Premium EDM...' : 'Generate Premium EDM Track'}
          </button>
        </div>
      </div>
      {audioUrl && (
        <div className="mt-6">
          <AudioPlayer 
            key={audioUrl} 
            src={audioUrl} 
            title="Generated Song" 
            className="w-full" 
            showWaveformVisualizer 
          />
          <div className="flex gap-3 mt-3">
            <a
              href={audioUrl}
              download="generated-song.ogg"
              className="inline-block px-4 py-2 bg-cyan-600 text-white rounded-lg shadow hover:bg-cyan-700 transition-all"
            >
              Download Audio
            </a>
            <a
              href={audioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-4 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition-all"
            >
              Open in New Tab
            </a>
          </div>
          
          {/* Direct Audio Element as Fallback */}
          <div className="mt-4 p-3 bg-dark-700/50 rounded-lg">
            <p className="text-gray-300 text-sm mb-2">If audio player doesn't work, try this direct player:</p>
            <audio controls className="w-full" preload="metadata">
              <source src={audioUrl} type="audio/ogg" />
              <source src={audioUrl} type="audio/mpeg" />
              Your browser does not support the audio element.
            </audio>
          </div>
        </div>
      )}
      {showSubModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-dark-800 rounded-xl p-8 max-w-md w-full relative border border-cyan-500">
            <button className="absolute top-2 right-2 text-cyan-400" onClick={() => setShowSubModal(false)}>&times;</button>
            <h2 className="text-xl font-bold mb-4 text-cyan-400 flex items-center">Upgrade to Pro</h2>
            <p className="text-white mb-4">Your free credits are used up. Subscribe to unlock unlimited text-to-song and premium features!</p>
            <button className="w-full py-3 rounded-lg bg-gradient-to-r from-cyan-400 to-purple-500 text-white font-bold text-lg shadow-lg hover:bg-cyan-300 transition-all" onClick={() => window.location.hash = '#subscription'}>Go to Subscription</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TextToSong;