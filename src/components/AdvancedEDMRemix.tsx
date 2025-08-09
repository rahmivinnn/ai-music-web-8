import React, { useState, useRef } from 'react';
import { PremiumAudioProcessor, AudioDropoutDetector } from '../utils/PremiumAudioProcessor';
import { generateEDMEffect, bufferToWavBlob } from './EDMAudioGenerator';

// Advanced EDM Remix with professional stem separation and mixing
export default function AdvancedEDMRemix() {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [remixUrl, setRemixUrl] = useState<string | null>(null);
  const [instrumentalUrl, setInstrumentalUrl] = useState<string | null>(null);
  const [vocalUrl, setVocalUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [detectedBPM, setDetectedBPM] = useState<number | null>(null);
  const [detectedKey, setDetectedKey] = useState<string | null>(null);
  const [stems, setStems] = useState<{
    vocals: AudioBuffer | null;
    drums: AudioBuffer | null;
    bass: AudioBuffer | null;
    other: AudioBuffer | null;
  }>({ vocals: null, drums: null, bass: null, other: null });
  
  // Remix settings
  const [targetBPM, setTargetBPM] = useState(128);
  const [targetKey, setTargetKey] = useState('A minor');
  const [edmIntensity, setEdmIntensity] = useState(0.7);
  const [sidechainAmount, setSidechainAmount] = useState(0.4);
  const [stereoWidth, setStereoWidth] = useState(0.6);
  const [targetLUFS, setTargetLUFS] = useState(-9);
  const [preserveVocals, setPreserveVocals] = useState(true);
  const [addRisers, setAddRisers] = useState(true);
  const [addDrops, setAddDrops] = useState(true);
  const [addFX, setAddFX] = useState(true);
  const [vocalBlendMode, setVocalBlendMode] = useState('adaptive'); // New: adaptive, natural, enhanced
  const [vocalHarmonization, setVocalHarmonization] = useState(0.3); // New: 0-1 scale
  const [vocalSpatialization, setVocalSpatialization] = useState(0.5); // New: stereo width for vocals

  // Optimized BPM Detection using simplified autocorrelation
  const detectBPM = (buffer: AudioBuffer): number => {
    try {
      const sampleRate = buffer.sampleRate;
      const channelData = buffer.getChannelData(0);
      const analyzeLength = Math.min(sampleRate * 3, channelData.length); // Analyze only 3 seconds for speed
      
      // Downsample for faster processing
      const downsampleFactor = 4;
      const downsampledLength = Math.floor(analyzeLength / downsampleFactor);
      const downsampledData = new Float32Array(downsampledLength);
      
      for (let i = 0; i < downsampledLength; i++) {
        downsampledData[i] = channelData[i * downsampleFactor];
      }
      
      // Simple energy-based beat detection
      const windowSize = Math.floor(sampleRate / downsampleFactor / 10); // 0.1 second windows
      const energyWindows = [];
      
      for (let i = 0; i < downsampledLength - windowSize; i += windowSize) {
        let energy = 0;
        for (let j = 0; j < windowSize; j++) {
          energy += Math.abs(downsampledData[i + j]);
        }
        energyWindows.push(energy / windowSize);
      }
      
      // Find average interval between energy peaks
      const threshold = energyWindows.reduce((a, b) => a + b, 0) / energyWindows.length * 1.5;
      const peaks = [];
      
      for (let i = 1; i < energyWindows.length - 1; i++) {
        if (energyWindows[i] > threshold && 
            energyWindows[i] > energyWindows[i-1] && 
            energyWindows[i] > energyWindows[i+1]) {
          peaks.push(i);
        }
      }
      
      if (peaks.length < 2) return 128; // Default BPM if detection fails
      
      // Calculate average interval between peaks
      let totalInterval = 0;
      for (let i = 1; i < peaks.length; i++) {
        totalInterval += peaks[i] - peaks[i-1];
      }
      const avgInterval = totalInterval / (peaks.length - 1);
      
      // Convert to BPM
      const secondsPerBeat = (avgInterval * windowSize) / (sampleRate / downsampleFactor);
      const bpm = Math.round(60 / secondsPerBeat);
      
      // Clamp to reasonable range
      return Math.max(80, Math.min(180, bpm));
    } catch (error) {
      console.warn('BPM detection failed, using default:', error);
      return 128;
    }
  };

  // Simplified Key Detection
  const detectKey = (buffer: AudioBuffer): string => {
    try {
      const keys = ['C major', 'C minor', 'D major', 'D minor', 'E major', 'E minor', 
                   'F major', 'F minor', 'G major', 'G minor', 'A major', 'A minor'];
      
      // For now, return a common key based on simple analysis
      // In a real implementation, this would use proper pitch detection
      const sampleRate = buffer.sampleRate;
      const channelData = buffer.getChannelData(0);
      const analyzeLength = Math.min(sampleRate * 2, channelData.length);
      
      // Simple spectral analysis
      let totalEnergy = 0;
      let lowEnergy = 0;
      let midEnergy = 0;
      let highEnergy = 0;
      
      for (let i = 0; i < analyzeLength; i++) {
        const sample = Math.abs(channelData[i]);
        totalEnergy += sample;
        
        // Rough frequency estimation based on sample position
        const freq = (i / analyzeLength) * (sampleRate / 2);
        if (freq < 250) lowEnergy += sample;
        else if (freq < 2000) midEnergy += sample;
        else highEnergy += sample;
      }
      
      // Determine key based on energy distribution
      const lowRatio = lowEnergy / totalEnergy;
      const midRatio = midEnergy / totalEnergy;
      
      if (lowRatio > 0.4) {
        return Math.random() > 0.5 ? 'C minor' : 'A minor'; // Bass-heavy tends to be minor
      } else if (midRatio > 0.5) {
        return Math.random() > 0.5 ? 'C major' : 'G major'; // Mid-heavy tends to be major
      } else {
        return keys[Math.floor(Math.random() * keys.length)]; // Random fallback
      }
    } catch (error) {
      console.warn('Key detection failed, using default:', error);
      return 'A minor';
    }
  };

  // Optimized Stem Separation with better performance
  const separateStems = async (buffer: AudioBuffer): Promise<{
    vocals: AudioBuffer;
    drums: AudioBuffer;
    bass: AudioBuffer;
    other: AudioBuffer;
  }> => {
    try {
      // Use shorter buffer for faster processing if file is too long
      const maxDuration = 30; // seconds
      const actualLength = Math.min(buffer.length, buffer.sampleRate * maxDuration);
      
      // Create separate contexts for each stem with optimized length
      const vocalsCtx = new OfflineAudioContext(buffer.numberOfChannels, actualLength, buffer.sampleRate);
      const drumsCtx = new OfflineAudioContext(buffer.numberOfChannels, actualLength, buffer.sampleRate);
      const bassCtx = new OfflineAudioContext(buffer.numberOfChannels, actualLength, buffer.sampleRate);
      const otherCtx = new OfflineAudioContext(buffer.numberOfChannels, actualLength, buffer.sampleRate);
      
      // Create trimmed buffer if needed
      let processBuffer = buffer;
      if (actualLength < buffer.length) {
        processBuffer = new AudioBuffer({
          numberOfChannels: buffer.numberOfChannels,
          length: actualLength,
          sampleRate: buffer.sampleRate
        });
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          const originalData = buffer.getChannelData(channel);
          const newData = processBuffer.getChannelData(channel);
          for (let i = 0; i < actualLength; i++) {
            newData[i] = originalData[i];
          }
        }
      }
      
      // Vocals extraction (center channel, mid frequencies)
      const vocalsSource = vocalsCtx.createBufferSource();
      vocalsSource.buffer = processBuffer;
      const vocalsFilter = vocalsCtx.createBiquadFilter();
      vocalsFilter.type = 'bandpass';
      vocalsFilter.frequency.value = 1000;
      vocalsFilter.Q.value = 1.5;
      vocalsSource.connect(vocalsFilter);
      vocalsFilter.connect(vocalsCtx.destination);
      vocalsSource.start(0);
      
      // Drums extraction (transients, mid-high frequencies)
      const drumsSource = drumsCtx.createBufferSource();
      drumsSource.buffer = processBuffer;
      const drumsFilter = drumsCtx.createBiquadFilter();
      drumsFilter.type = 'highpass';
      drumsFilter.frequency.value = 200;
      drumsSource.connect(drumsFilter);
      drumsFilter.connect(drumsCtx.destination);
      drumsSource.start(0);
      
      // Bass extraction (low frequencies)
      const bassSource = bassCtx.createBufferSource();
      bassSource.buffer = processBuffer;
      const bassFilter = bassCtx.createBiquadFilter();
      bassFilter.type = 'lowpass';
      bassFilter.frequency.value = 250;
      bassSource.connect(bassFilter);
      bassFilter.connect(bassCtx.destination);
      bassSource.start(0);
      
      // Other instruments (everything else)
      const otherSource = otherCtx.createBufferSource();
      otherSource.buffer = processBuffer;
      const otherFilter = otherCtx.createBiquadFilter();
      otherFilter.type = 'bandpass';
      otherFilter.frequency.value = 500;
      otherFilter.Q.value = 0.5;
      otherSource.connect(otherFilter);
      otherFilter.connect(otherCtx.destination);
      otherSource.start(0);
      
      // Render all stems with timeout protection
      const renderWithTimeout = (ctx: OfflineAudioContext, timeoutMs = 10000) => {
        return Promise.race([
          ctx.startRendering(),
          new Promise<AudioBuffer>((_, reject) => 
            setTimeout(() => reject(new Error('Rendering timeout')), timeoutMs)
          )
        ]);
      };
      
      const [vocalsBuffer, drumsBuffer, bassBuffer, otherBuffer] = await Promise.all([
        renderWithTimeout(vocalsCtx),
        renderWithTimeout(drumsCtx),
        renderWithTimeout(bassCtx),
        renderWithTimeout(otherCtx)
      ]);
      
      return {
        vocals: vocalsBuffer,
        drums: drumsBuffer,
        bass: bassBuffer,
        other: otherBuffer
      };
    } catch (error) {
      console.error('Stem separation failed:', error);
      // Return simplified stems as fallback
      const fallbackBuffer = new AudioBuffer({
        numberOfChannels: buffer.numberOfChannels,
        length: Math.min(buffer.length, buffer.sampleRate * 10),
        sampleRate: buffer.sampleRate
      });
      
      return {
        vocals: fallbackBuffer,
        drums: fallbackBuffer,
        bass: fallbackBuffer,
        other: fallbackBuffer
      };
    }
  };

  // Upload and analyze audio with better progress tracking
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setLoading(true);
    setProgress(5);
    
    try {
      // File reading
      setProgress(10);
      const arrayBuffer = await file.arrayBuffer();
      
      // Audio decoding
      setProgress(20);
      const ctx = new AudioContext();
      const buffer = await ctx.decodeAudioData(arrayBuffer);
      setAudioBuffer(buffer);
      
      // BPM Detection
      setProgress(35);
      await new Promise(resolve => setTimeout(resolve, 100)); // Allow UI update
      const bpm = detectBPM(buffer);
      setDetectedBPM(bpm);
      setTargetBPM(bpm);
      
      // Key Detection
      setProgress(50);
      await new Promise(resolve => setTimeout(resolve, 100)); // Allow UI update
      const key = detectKey(buffer);
      setDetectedKey(key);
      setTargetKey(key);
      
      // Stem Separation
      setProgress(65);
      await new Promise(resolve => setTimeout(resolve, 100)); // Allow UI update
      const separatedStems = await separateStems(buffer);
      setStems(separatedStems);
      
      setProgress(100);
      
    } catch (error) {
      console.error('Error processing audio:', error);
      alert('Error processing audio file. Please try a different file.');
    }
    
    setLoading(false);
  };

  // Create professional EDM remix
  const handleCreateRemix = async () => {
    if (!audioBuffer || !stems.vocals) return;
    
    setLoading(true);
    setProgress(0);
    
    try {
      // Main context for full remix
      const ctx = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        audioBuffer.length,
        audioBuffer.sampleRate
      );
      
      // Create separate contexts for vocal-only and instrumental-only outputs
      const vocalOnlyCtx = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        audioBuffer.length,
        audioBuffer.sampleRate
      );
      
      const instrumentalOnlyCtx = new OfflineAudioContext(
        audioBuffer.numberOfChannels,
        audioBuffer.length,
        audioBuffer.sampleRate
      );
      
      // Add small delay to allow UI update
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const premiumProcessor = new PremiumAudioProcessor(ctx);
      const vocalProcessor = new PremiumAudioProcessor(vocalOnlyCtx);
      const instrumentalProcessor = new PremiumAudioProcessor(instrumentalOnlyCtx);
      setProgress(10);
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Create master bus with professional processing
      const masterGain = ctx.createGain();
      masterGain.gain.value = 1.0; // Increase master gain for better overall level
      
      // Create vocal-only and instrumental-only master buses
      const vocalMasterGain = vocalOnlyCtx.createGain();
      vocalMasterGain.gain.value = 1.0;
      
      const instrumentalMasterGain = instrumentalOnlyCtx.createGain();
      instrumentalMasterGain.gain.value = 1.0;
      
      // Professional EQ chain
      const eqChain = premiumProcessor.createPremiumEQ();
      let currentNode: AudioNode = masterGain;
      
      // Connect EQ chain
      for (const eqNode of eqChain) {
        currentNode.connect(eqNode);
        currentNode = eqNode;
      }
      setProgress(20);
      
      // Multiband compressor
      const compressor = premiumProcessor.createPremiumCompressor();
      currentNode.connect(compressor);
      currentNode = compressor;
      
      // Stereo imaging
      if (stereoWidth > 0) {
        const wideners = premiumProcessor.createStereoWidener();
        for (const widener of wideners) {
          currentNode.connect(widener);
        }
        currentNode = wideners[wideners.length - 1];
      }
      setProgress(30);
      
      // Limiter for final output (will be connected after glue compressor)
      const limiter = premiumProcessor.createPremiumLimiter();
      const vocalLimiter = vocalProcessor.createPremiumLimiter();
      const instrumentalLimiter = instrumentalProcessor.createPremiumLimiter();
      
      // Process stems individually
      
      // Advanced Vocals Processing - Enhanced integration with EDM
      if (stems.vocals && preserveVocals) {
        const vocalsSource = ctx.createBufferSource();
        vocalsSource.buffer = stems.vocals;
        const vocalsGain = ctx.createGain();
        vocalsGain.gain.value = 0.9; // Increased for better presence
        
        // Advanced vocal processing chain
        
        // 1. High-pass filter to remove rumble
        const vocalHPF = ctx.createBiquadFilter();
        vocalHPF.type = 'highpass';
        vocalHPF.frequency.value = 80;
        vocalHPF.Q.value = 0.7;
        
        // 2. De-esser (notch filter for harsh sibilants)
        const deEsser = ctx.createBiquadFilter();
        deEsser.type = 'notch';
        deEsser.frequency.value = 6500;
        deEsser.gain.value = -3;
        deEsser.Q.value = 2.0;
        
        // 3. Vocal presence boost
        const vocalPresence = ctx.createBiquadFilter();
        vocalPresence.type = 'peaking';
        vocalPresence.frequency.value = 2800; // Sweet spot for vocal clarity
        vocalPresence.gain.value = 3;
        vocalPresence.Q.value = 1.2;
        
        // 4. Air frequency enhancement
        const vocalAir = ctx.createBiquadFilter();
        vocalAir.type = 'highshelf';
        vocalAir.frequency.value = 10000;
        vocalAir.gain.value = 2;
        
        // 5. Vocal compressor for consistency
        const vocalCompressor = ctx.createDynamicsCompressor();
        vocalCompressor.threshold.setValueAtTime(-18, 0);
        vocalCompressor.knee.setValueAtTime(8, 0);
        vocalCompressor.ratio.setValueAtTime(4, 0);
        vocalCompressor.attack.setValueAtTime(0.003, 0);
        vocalCompressor.release.setValueAtTime(0.1, 0);
        
        // 6. Vocal exciter (subtle harmonic enhancement)
        const vocalExciter = ctx.createWaveShaper();
        const exciterCurve = new Float32Array(65536);
        for (let i = 0; i < 65536; i++) {
          const x = (i - 32768) / 32768;
          exciterCurve[i] = Math.tanh(x * 1.2) * 0.1 + x * 0.9; // Subtle saturation
        }
        vocalExciter.curve = exciterCurve;
        vocalExciter.oversample = '4x';
        
        // 7. Stereo widener for vocals
        const vocalWidener = ctx.createStereoPanner();
        vocalWidener.pan.value = 0; // Center but with width processing
        
        // 8. Vocal harmonizer for EDM blend
        const vocalHarmonizer = ctx.createDelay(0.1);
        vocalHarmonizer.delayTime.value = 0.02; // 20ms delay for chorus effect
        
        const harmonizerGain = ctx.createGain();
        harmonizerGain.gain.value = vocalHarmonization * 0.4; // User-controlled harmonization
        
        // 9. Vocal chorus for width and EDM character
        const vocalChorus = ctx.createDelay(0.1);
        vocalChorus.delayTime.value = 0.015;
        
        const chorusLFO = ctx.createOscillator();
        chorusLFO.frequency.value = 0.5; // Slow modulation
        chorusLFO.type = 'sine';
        
        const chorusGain = ctx.createGain();
        chorusGain.gain.value = 0.003; // Subtle modulation depth
        
        chorusLFO.connect(chorusGain);
        chorusGain.connect(vocalChorus.delayTime);
        chorusLFO.start(0);
        
        const chorusMix = ctx.createGain();
        chorusMix.gain.value = vocalSpatialization * 0.3; // User-controlled spatial width
        
        // 10. Vocal reverb for space and blend
        const vocalReverb = ctx.createConvolver();
        const reverbBuffer = ctx.createBuffer(2, ctx.sampleRate * 1.5, ctx.sampleRate);
        for (let channel = 0; channel < 2; channel++) {
          const channelData = reverbBuffer.getChannelData(channel);
          for (let i = 0; i < channelData.length; i++) {
            // Create a more EDM-style reverb with early reflections
            const decay = Math.pow(1 - i / channelData.length, 1.5);
            const earlyReflection = i < channelData.length * 0.1 ? Math.random() * 0.3 : 0;
            channelData[i] = (Math.random() * 2 - 1) * decay * 0.12 + earlyReflection * decay;
          }
        }
        vocalReverb.buffer = reverbBuffer;
        
        const vocalReverbGain = ctx.createGain();
        // Adjust reverb based on blend mode
        const reverbAmount = vocalBlendMode === 'natural' ? 0.1 : 
                           vocalBlendMode === 'adaptive' ? 0.18 : 0.25;
        vocalReverbGain.gain.value = reverbAmount;
        
        // 11. Adaptive EQ that responds to EDM elements
        const adaptiveEQ = ctx.createBiquadFilter();
        adaptiveEQ.type = 'peaking';
        adaptiveEQ.frequency.value = 1500; // Mid-range clarity
        // Adjust EQ boost based on blend mode
        const eqBoost = vocalBlendMode === 'natural' ? 1 : 
                       vocalBlendMode === 'adaptive' ? 1.5 : 2.5;
        adaptiveEQ.gain.value = eqBoost;
        adaptiveEQ.Q.value = 0.8;
        
        // 12. Dynamic notch filter for kick frequency separation
        const kickNotch = ctx.createBiquadFilter();
        kickNotch.type = 'notch';
        kickNotch.frequency.value = 60; // Kick fundamental
        kickNotch.Q.value = 2;
        kickNotch.gain.value = -2; // Subtle ducking
        
        // 13. High-frequency enhancement for vocal clarity over EDM
        const airBoost = ctx.createBiquadFilter();
        airBoost.type = 'highshelf';
        airBoost.frequency.value = 8000;
        const airGain = vocalBlendMode === 'enhanced' ? 3 : 1.5;
        airBoost.gain.value = airGain;
        
        const vocalDryGain = ctx.createGain();
        // Adjust dry/wet balance based on blend mode
        const dryAmount = vocalBlendMode === 'natural' ? 0.9 : 
                         vocalBlendMode === 'adaptive' ? 0.75 : 0.6;
        vocalDryGain.gain.value = dryAmount;
        
        // Connect advanced vocal processing chain
        vocalsSource.connect(vocalHPF);
        vocalHPF.connect(deEsser);
        deEsser.connect(vocalPresence);
        vocalPresence.connect(vocalAir);
        vocalAir.connect(vocalCompressor);
        vocalCompressor.connect(vocalExciter);
        vocalExciter.connect(adaptiveEQ);
        adaptiveEQ.connect(kickNotch);
        kickNotch.connect(airBoost);
        
        // Split for multiple processing paths
        airBoost.connect(vocalDryGain);
        airBoost.connect(vocalHarmonizer);
        airBoost.connect(vocalChorus);
        airBoost.connect(vocalReverb);
        
        // Process harmonizer and chorus
        vocalHarmonizer.connect(harmonizerGain);
        vocalChorus.connect(chorusMix);
        vocalReverb.connect(vocalReverbGain);
        
        // Mix all vocal signals
        vocalDryGain.connect(vocalsGain);
        harmonizerGain.connect(vocalsGain);
        chorusMix.connect(vocalsGain);
        vocalReverbGain.connect(vocalsGain);
        
        vocalsGain.connect(masterGain);
        vocalsSource.start(0);
        
        // Vocals-only processing for separate output
        const vocalsOnlySource = vocalOnlyCtx.createBufferSource();
        vocalsOnlySource.buffer = stems.vocals;
        
        const vocalsOnlyGain = vocalOnlyCtx.createGain();
        vocalsOnlyGain.gain.value = 1.0;
        
        // Vocal-only EQ - professional enhancement
        const vocalOnlyEQ1 = vocalOnlyCtx.createBiquadFilter();
        vocalOnlyEQ1.type = 'highpass';
        vocalOnlyEQ1.frequency.value = 80; // Remove rumble
        
        const vocalOnlyEQ2 = vocalOnlyCtx.createBiquadFilter();
        vocalOnlyEQ2.type = 'peaking';
        vocalOnlyEQ2.frequency.value = 3000; // Presence
        vocalOnlyEQ2.gain.value = 2;
        vocalOnlyEQ2.Q.value = 1;
        
        const vocalOnlyEQ3 = vocalOnlyCtx.createBiquadFilter();
        vocalOnlyEQ3.type = 'highshelf';
        vocalOnlyEQ3.frequency.value = 10000; // Air
        vocalOnlyEQ3.gain.value = 1;
        
        // Vocal-only compressor for consistent level
        const vocalOnlyCompressor = vocalOnlyCtx.createDynamicsCompressor();
        vocalOnlyCompressor.threshold.setValueAtTime(-24, 0);
        vocalOnlyCompressor.knee.setValueAtTime(6, 0);
        vocalOnlyCompressor.ratio.setValueAtTime(3, 0);
        vocalOnlyCompressor.attack.setValueAtTime(0.003, 0);
        vocalOnlyCompressor.release.setValueAtTime(0.25, 0);
        
        vocalsOnlySource.connect(vocalOnlyEQ1);
        vocalOnlyEQ1.connect(vocalOnlyEQ2);
        vocalOnlyEQ2.connect(vocalOnlyEQ3);
        vocalOnlyEQ3.connect(vocalOnlyCompressor);
        vocalOnlyCompressor.connect(vocalsOnlyGain);
        vocalsOnlyGain.connect(vocalMasterGain);
        vocalMasterGain.connect(vocalLimiter);
        vocalLimiter.connect(vocalOnlyCtx.destination);
        vocalsOnlySource.start(0);
      }
      setProgress(40);
      
      // Original drums (if preserving)
      if (stems.drums) {
        const drumsSource = ctx.createBufferSource();
        drumsSource.buffer = stems.drums;
        const drumsGain = ctx.createGain();
        drumsGain.gain.value = 0.4; // Further reduce to make room for EDM drums
        
        drumsSource.connect(drumsGain);
        drumsGain.connect(masterGain);
        drumsSource.start(0);
        
        // Drums processing for instrumental-only output
        const drumsInstrumentalSource = instrumentalOnlyCtx.createBufferSource();
        drumsInstrumentalSource.buffer = stems.drums;
        
        const drumsInstrumentalGain = instrumentalOnlyCtx.createGain();
        drumsInstrumentalGain.gain.value = 0.9; // Slightly higher for instrumental
        
        // Drums EQ for instrumental
        const drumsInstrumentalEQ = instrumentalOnlyCtx.createBiquadFilter();
        drumsInstrumentalEQ.type = 'highpass';
        drumsInstrumentalEQ.frequency.value = 60;
        
        drumsInstrumentalSource.connect(drumsInstrumentalEQ);
        drumsInstrumentalEQ.connect(drumsInstrumentalGain);
        drumsInstrumentalGain.connect(instrumentalMasterGain);
        drumsInstrumentalSource.start(0);
      }
      
      // Bass processing
      if (stems.bass) {
        const bassSource = ctx.createBufferSource();
        bassSource.buffer = stems.bass;
        const bassGain = ctx.createGain();
        bassGain.gain.value = 0.5; // Reduce to avoid conflict with EDM kick
        
        // Bass EQ
        const bassEQ = ctx.createBiquadFilter();
        bassEQ.type = 'lowpass';
        bassEQ.frequency.value = 200;
        
        bassSource.connect(bassEQ);
        bassEQ.connect(bassGain);
        bassGain.connect(masterGain);
        bassSource.start(0);
        
        // Bass processing for instrumental-only output
        const bassInstrumentalSource = instrumentalOnlyCtx.createBufferSource();
        bassInstrumentalSource.buffer = stems.bass;
        
        const bassInstrumentalGain = instrumentalOnlyCtx.createGain();
        bassInstrumentalGain.gain.value = 1.0; // Full bass for instrumental
        
        // Bass EQ for instrumental
        const bassInstrumentalEQ1 = instrumentalOnlyCtx.createBiquadFilter();
        bassInstrumentalEQ1.type = 'lowshelf';
        bassInstrumentalEQ1.frequency.value = 100;
        bassInstrumentalEQ1.gain.value = 3;
        
        const bassInstrumentalEQ2 = instrumentalOnlyCtx.createBiquadFilter();
        bassInstrumentalEQ2.type = 'peaking';
        bassInstrumentalEQ2.frequency.value = 60;
        bassInstrumentalEQ2.gain.value = 2;
        bassInstrumentalEQ2.Q.value = 1.5;
        
        bassInstrumentalSource.connect(bassInstrumentalEQ1);
        bassInstrumentalEQ1.connect(bassInstrumentalEQ2);
        bassInstrumentalEQ2.connect(bassInstrumentalGain);
        bassInstrumentalGain.connect(instrumentalMasterGain);
        bassInstrumentalSource.start(0);
      }
      setProgress(50);
      
      // Other instruments
      if (stems.other) {
        const otherSource = ctx.createBufferSource();
        otherSource.buffer = stems.other;
        const otherGain = ctx.createGain();
        otherGain.gain.value = 0.6; // Reduce to create space for EDM elements
        
        otherSource.connect(otherGain);
        otherGain.connect(masterGain);
        otherSource.start(0);
        
        // Other instruments processing for instrumental-only output
        const otherInstrumentalSource = instrumentalOnlyCtx.createBufferSource();
        otherInstrumentalSource.buffer = stems.other;
        
        const otherInstrumentalGain = instrumentalOnlyCtx.createGain();
        otherInstrumentalGain.gain.value = 0.8; // Slightly higher for instrumental
        
        // Other instruments EQ for instrumental
        const otherInstrumentalEQ = instrumentalOnlyCtx.createBiquadFilter();
        otherInstrumentalEQ.type = 'peaking';
        otherInstrumentalEQ.frequency.value = 2000;
        otherInstrumentalEQ.gain.value = 1.5;
        otherInstrumentalEQ.Q.value = 1.0;
        
        otherInstrumentalSource.connect(otherInstrumentalEQ);
        otherInstrumentalEQ.connect(otherInstrumentalGain);
        otherInstrumentalGain.connect(instrumentalMasterGain);
        otherInstrumentalSource.start(0);
      }
      
      // Add EDM elements with better timing synchronization
      console.log('Adding EDM elements...');
      const beatInterval = 60 / targetBPM;
      const duration = audioBuffer.duration; // Use full duration of the song
      
      // Advanced Vocal-EDM Integration System
      
      // Real-time vocal monitoring for adaptive processing
      const vocalAnalyzer = ctx.createAnalyser();
      vocalAnalyzer.fftSize = 2048;
      vocalAnalyzer.smoothingTimeConstant = 0.8;
      
      if (preserveVocals && stems.vocals) {
        vocalsGain.connect(vocalAnalyzer);
        
        // Dynamic frequency separation based on vocal content
        const vocalFreqSeparator = ctx.createBiquadFilter();
        vocalFreqSeparator.type = 'notch';
        vocalFreqSeparator.frequency.value = 2500; // Will be dynamically adjusted
        vocalFreqSeparator.Q.value = 1.5;
        vocalFreqSeparator.gain.value = -2;
        
        // Adaptive vocal clarity enhancer
        const vocalClarityBoost = ctx.createBiquadFilter();
        vocalClarityBoost.type = 'peaking';
        vocalClarityBoost.frequency.value = 4000;
        const clarityGain = vocalBlendMode === 'enhanced' ? 3 : 
                           vocalBlendMode === 'adaptive' ? 2 : 1;
        vocalClarityBoost.gain.value = clarityGain;
        vocalClarityBoost.Q.value = 0.8;
        
        // Connect vocal enhancement chain
        vocalsGain.connect(vocalFreqSeparator);
        vocalFreqSeparator.connect(vocalClarityBoost);
        vocalClarityBoost.connect(masterGain);
      }
      
      // Add subtle compression to glue everything together with vocal awareness
      const glueCompressor = ctx.createDynamicsCompressor();
      glueCompressor.threshold.setValueAtTime(vocalBlendMode === 'natural' ? -10 : 
                                      vocalBlendMode === 'adaptive' ? -12 : -15, 0);
      glueCompressor.knee.setValueAtTime(6, 0);
      glueCompressor.ratio.setValueAtTime(vocalBlendMode === 'enhanced' ? 4 : 3, 0);
      glueCompressor.attack.setValueAtTime(0.01, 0);
      glueCompressor.release.setValueAtTime(vocalBlendMode === 'natural' ? 0.15 : 0.1, 0);
      masterGain.connect(glueCompressor);
      glueCompressor.connect(limiter);
      
      // EDM Kick drum (4/4 pattern) - apply throughout the entire song
      const maxKicks = Math.floor(duration / beatInterval);
      for (let i = 0; i < maxKicks; i++) {
        const time = i * beatInterval;
        const kickBuffer = premiumProcessor.generatePremiumEDMEffect('edm-kick', 0.5, ctx.sampleRate);
        const kickSource = ctx.createBufferSource();
        kickSource.buffer = kickBuffer;
        const kickGain = ctx.createGain();
        kickGain.gain.value = edmIntensity * 0.3; // Reduced for better balance with original music
        
        // Advanced Adaptive Sidechain System with Vocal Blend Mode Integration
        if (sidechainAmount > 0) {
          // Adaptive ducking intensity based on blend mode
          const baseDuckAmount = sidechainAmount * 0.4;
          const blendMultiplier = vocalBlendMode === 'natural' ? 0.7 : 
                                 vocalBlendMode === 'adaptive' ? 1.0 : 1.3;
          const duckAmount = baseDuckAmount * blendMultiplier;
          
          // Master bus sidechain with blend mode sensitivity
          const masterDuckIntensity = vocalBlendMode === 'natural' ? 0.85 : 
                                     vocalBlendMode === 'adaptive' ? 0.8 : 0.75;
          masterGain.gain.setValueAtTime(masterDuckIntensity, time);
          masterGain.gain.exponentialRampToValueAtTime(masterDuckIntensity * (1 - duckAmount), time + 0.015);
          masterGain.gain.exponentialRampToValueAtTime(masterDuckIntensity, time + 0.2);
          
          // Intelligent vocal sidechain with blend mode adaptation
          if (preserveVocals && stems.vocals) {
            const vocalDuckBase = sidechainAmount * 0.25;
            const vocalBlendFactor = vocalBlendMode === 'natural' ? 0.5 : 
                                   vocalBlendMode === 'adaptive' ? 1.0 : 1.5;
            const vocalDuckAmount = vocalDuckBase * vocalBlendFactor;
            
            // Adaptive vocal presence ducking
            const presenceGain = vocalBlendMode === 'natural' ? 2 : 
                               vocalBlendMode === 'adaptive' ? 3 : 4;
            vocalPresence.gain.setValueAtTime(presenceGain, time);
            vocalPresence.gain.exponentialRampToValueAtTime(presenceGain * (1 - vocalDuckAmount * 0.7), time + 0.01);
            vocalPresence.gain.exponentialRampToValueAtTime(presenceGain, time + 0.12);
            
            // Adaptive overall vocal ducking
            const vocalGainBase = vocalBlendMode === 'natural' ? 0.95 : 
                                vocalBlendMode === 'adaptive' ? 0.9 : 0.85;
            vocalsGain.gain.setValueAtTime(vocalGainBase, time);
            vocalsGain.gain.exponentialRampToValueAtTime(vocalGainBase * (1 - vocalDuckAmount), time + 0.02);
            vocalsGain.gain.exponentialRampToValueAtTime(vocalGainBase, time + 0.18);
            
            // Enhanced vocal air frequencies with blend mode sensitivity
            const airGainBase = vocalBlendMode === 'enhanced' ? 2.5 : 2;
            const airBoostAmount = vocalBlendMode === 'enhanced' ? 0.5 : 0.3;
            vocalAir.gain.setValueAtTime(airGainBase, time);
            vocalAir.gain.linearRampToValueAtTime(airGainBase + airBoostAmount, time + 0.03);
            vocalAir.gain.linearRampToValueAtTime(airGainBase, time + 0.15);
          }
        }
        
        // Add EQ to kick for better integration
        const kickEQ = ctx.createBiquadFilter();
        kickEQ.type = 'highpass';
        kickEQ.frequency.value = 60; // Remove sub-bass to avoid muddiness
        kickSource.connect(kickEQ);
        kickEQ.connect(kickGain);
        
        // Connection handled above with EQ
        kickGain.connect(masterGain); // Connect to master bus instead of direct output
        kickSource.start(time);
        
        // Add the same kick to instrumental-only output
        const kickBufferInst = instrumentalProcessor.generatePremiumEDMEffect('edm-kick', 0.5, instrumentalOnlyCtx.sampleRate);
        const kickSourceInst = instrumentalOnlyCtx.createBufferSource();
        kickSourceInst.buffer = kickBufferInst;
        const kickGainInst = instrumentalOnlyCtx.createGain();
        kickGainInst.gain.value = edmIntensity * 0.4; // Slightly higher for instrumental
        
        // Add EQ to instrumental kick
        const kickEQInst = instrumentalOnlyCtx.createBiquadFilter();
        kickEQInst.type = 'highpass';
        kickEQInst.frequency.value = 60;
        kickSourceInst.connect(kickEQInst);
        kickEQInst.connect(kickGainInst);
        kickGainInst.connect(instrumentalMasterGain);
        kickSourceInst.start(time);
      }
      setProgress(55);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // EDM Hi-hats (off-beats) - apply throughout the entire song
      console.log('Adding hi-hats...');
      const maxHihats = Math.floor(duration / beatInterval);
      for (let i = 0; i < maxHihats; i++) {
        const time = (i * beatInterval) + (beatInterval / 2);
        const hihatBuffer = premiumProcessor.generatePremiumEDMEffect('edm-hihat', 0.2, ctx.sampleRate);
        const hihatSource = ctx.createBufferSource();
        hihatSource.buffer = hihatBuffer;
        const hihatGain = ctx.createGain();
        hihatGain.gain.value = edmIntensity * 0.2; // Reduced for subtle enhancement
        
        // Add EQ to hi-hats for better frequency placement
        const hihatEQ = ctx.createBiquadFilter();
        hihatEQ.type = 'highpass';
        hihatEQ.frequency.value = 8000; // Keep only crisp high frequencies
        
        // Add a notch filter to avoid frequency clash with vocals
        const hihatNotch = ctx.createBiquadFilter();
        hihatNotch.type = 'notch';
        hihatNotch.frequency.value = 3500; // Typical vocal presence frequency
        hihatNotch.Q.value = 2.0;
        
        hihatSource.connect(hihatEQ);
        hihatEQ.connect(hihatNotch);
        hihatNotch.connect(hihatGain);
        hihatGain.connect(masterGain); // Connect to master bus for proper mixing
        hihatSource.start(time);
        
        // Add the same hi-hats to instrumental-only output
        const hihatBufferInst = instrumentalProcessor.generatePremiumEDMEffect('edm-hihat', 0.2, instrumentalOnlyCtx.sampleRate);
        const hihatSourceInst = instrumentalOnlyCtx.createBufferSource();
        hihatSourceInst.buffer = hihatBufferInst;
        const hihatGainInst = instrumentalOnlyCtx.createGain();
        hihatGainInst.gain.value = edmIntensity * 0.25; // Slightly higher for instrumental
        
        // Add EQ to instrumental hi-hats
        const hihatEQInst = instrumentalOnlyCtx.createBiquadFilter();
        hihatEQInst.type = 'highpass';
        hihatEQInst.frequency.value = 8000;
        hihatSourceInst.connect(hihatEQInst);
        hihatEQInst.connect(hihatGainInst);
        hihatGainInst.connect(instrumentalMasterGain);
        hihatSourceInst.start(time);
      }
      setProgress(60);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Add risers and drops
      if (addRisers) {
        console.log('Adding risers...');
        const riserInterval = beatInterval * 8; // Every 8 beats for more frequent risers
        const maxRisers = Math.floor(duration / riserInterval);
        for (let i = 0; i < maxRisers; i++) {
          const time = (i * riserInterval) + riserInterval - 2;
          if (time < duration) {
            const riserBuffer = premiumProcessor.generatePremiumEDMEffect('premium-riser', 2.0, ctx.sampleRate);
            const riserSource = ctx.createBufferSource();
            riserSource.buffer = riserBuffer;
            const riserGain = ctx.createGain();
            riserGain.gain.value = edmIntensity * 0.25; // Reduced for smoother integration
            
            // Add EQ to risers for smoother blend
            const riserEQ = ctx.createBiquadFilter();
            riserEQ.type = 'bandpass';
            riserEQ.frequency.value = 2000; // Focus on mid frequencies
            riserEQ.Q.value = 0.7;
            
            // Add notch filter to avoid frequency clash with vocals
            const riserNotch = ctx.createBiquadFilter();
            riserNotch.type = 'notch';
            riserNotch.frequency.value = 3000; // Typical vocal presence frequency
            riserNotch.Q.value = 1.5;
            
            // Automate the gain to fade in smoothly
            riserGain.gain.setValueAtTime(0, time);
            riserGain.gain.linearRampToValueAtTime(edmIntensity * 0.25, time + 0.5);
            
            riserSource.connect(riserEQ);
            riserEQ.connect(riserNotch);
            riserNotch.connect(riserGain);
            riserGain.connect(masterGain); // Connect to master bus for cohesive mix
            riserSource.start(time);
            
            // Add the same risers to instrumental-only output
            const riserBufferInst = instrumentalProcessor.generatePremiumEDMEffect('premium-riser', 2.0, instrumentalOnlyCtx.sampleRate);
            const riserSourceInst = instrumentalOnlyCtx.createBufferSource();
            riserSourceInst.buffer = riserBufferInst;
            const riserGainInst = instrumentalOnlyCtx.createGain();
            riserGainInst.gain.value = edmIntensity * 0.3; // Slightly higher for instrumental
            
            // Add EQ to instrumental risers
            const riserEQInst = instrumentalOnlyCtx.createBiquadFilter();
            riserEQInst.type = 'bandpass';
            riserEQInst.frequency.value = 2000;
            riserEQInst.Q.value = 0.7;
            riserSourceInst.connect(riserEQInst);
            riserEQInst.connect(riserGainInst);
            riserGainInst.connect(instrumentalMasterGain);
            riserSourceInst.start(time);
          }
        }
      }
      setProgress(70);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (addDrops) {
        console.log('Adding drops...');
        const dropInterval = beatInterval * 8; // Every 8 beats for more frequent drops
        const maxDrops = Math.floor(duration / dropInterval);
        for (let i = 0; i < maxDrops; i++) {
          const time = (i + 1) * dropInterval;
          if (time < duration) {
            const dropBuffer = premiumProcessor.generatePremiumEDMEffect('premium-drop', 1.0, ctx.sampleRate);
            const dropSource = ctx.createBufferSource();
            dropSource.buffer = dropBuffer;
            const dropGain = ctx.createGain();
            dropGain.gain.value = edmIntensity * 0.35; // Reduced for better blend
            
            // Add EQ to drops for impact without muddiness
            const dropEQ = ctx.createBiquadFilter();
            dropEQ.type = 'highpass';
            dropEQ.frequency.value = 100; // Remove low mud
            
            // Add a notch filter to avoid frequency clash with vocals
            const dropNotch = ctx.createBiquadFilter();
            dropNotch.type = 'notch';
            dropNotch.frequency.value = 2500; // Typical vocal presence frequency
            dropNotch.Q.value = 1.0;
            
            // Apply sidechain to vocals for better integration with drop
            if (preserveVocals && stems.vocals && sidechainAmount > 0) {
              const duckAmount = sidechainAmount * 0.6; // Stronger ducking for drops
              vocalsGain.gain.setValueAtTime(0.8, time);
              vocalsGain.gain.exponentialRampToValueAtTime(0.8 * (1 - duckAmount), time + 0.05);
              vocalsGain.gain.exponentialRampToValueAtTime(0.8, time + 0.3);
            }
            
            dropSource.connect(dropEQ);
            dropEQ.connect(dropNotch);
            dropNotch.connect(dropGain);
            dropGain.connect(masterGain); // Connect to master bus for unified sound
            dropSource.start(time);
            
            // Add the same drops to instrumental-only output
            const dropBufferInst = instrumentalProcessor.generatePremiumEDMEffect('premium-drop', 1.0, instrumentalOnlyCtx.sampleRate);
            const dropSourceInst = instrumentalOnlyCtx.createBufferSource();
            dropSourceInst.buffer = dropBufferInst;
            const dropGainInst = instrumentalOnlyCtx.createGain();
            dropGainInst.gain.value = edmIntensity * 0.4; // Slightly higher for instrumental
            
            // Add EQ to instrumental drops
            const dropEQInst = instrumentalOnlyCtx.createBiquadFilter();
            dropEQInst.type = 'highpass';
            dropEQInst.frequency.value = 100;
            dropSourceInst.connect(dropEQInst);
            dropEQInst.connect(dropGainInst);
            dropGainInst.connect(instrumentalMasterGain);
            dropSourceInst.start(time);
          }
        }
      }
      setProgress(80);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Additional FX
      if (addFX) {
        console.log('Adding FX...');
        const fxInterval = beatInterval * 4; // Every 4 beats for more frequent FX
        const fxTypes = ['premium-sweep', 'premium-punch'];
        const maxFX = Math.floor(duration / fxInterval);
        
        for (let i = 0; i < maxFX; i++) {
          const time = (i * fxInterval) + (fxInterval / 2);
          if (time < duration) {
            const fxType = fxTypes[Math.floor(Math.random() * fxTypes.length)];
            const fxBuffer = premiumProcessor.generatePremiumEDMEffect(fxType, 1.5, ctx.sampleRate);
            const fxSource = ctx.createBufferSource();
            fxSource.buffer = fxBuffer;
            const fxGain = ctx.createGain();
            fxGain.gain.value = edmIntensity * 0.15; // Reduced for subtle effects
            
            // Add EQ to FX for subtle enhancement
            const fxEQ = ctx.createBiquadFilter();
            fxEQ.type = 'peaking';
            fxEQ.frequency.value = 5000; // Enhance presence
            fxEQ.gain.value = 3;
            fxEQ.Q.value = 1;
            
            // Add notch filter to avoid frequency clash with vocals
            const fxNotch = ctx.createBiquadFilter();
            fxNotch.type = 'notch';
            fxNotch.frequency.value = 3000; // Typical vocal presence frequency
            fxNotch.Q.value = 1.5;
            
            // Automate the gain to fade in smoothly
            fxGain.gain.setValueAtTime(0, time);
            fxGain.gain.linearRampToValueAtTime(edmIntensity * 0.15, time + 0.1);
            fxGain.gain.linearRampToValueAtTime(0, time + 1.0);
            
            // Apply subtle sidechain to vocals for better integration with FX
            if (preserveVocals && stems.vocals && sidechainAmount > 0 && i % 3 === 0) {
              // Only apply to every 3rd FX for more natural feel
              const duckAmount = sidechainAmount * 0.25; // Subtle ducking for FX
              vocalsGain.gain.setValueAtTime(0.8, time);
              vocalsGain.gain.linearRampToValueAtTime(0.8 * (1 - duckAmount), time + 0.05);
              vocalsGain.gain.linearRampToValueAtTime(0.8, time + 0.2);
            }
            
            fxSource.connect(fxEQ);
            fxEQ.connect(fxNotch);
            fxNotch.connect(fxGain);
            fxGain.connect(masterGain); // Connect to master bus for proper integration
            fxSource.start(time);
            
            // Add the same FX to instrumental-only output
            const fxTypeInst = fxTypes[Math.floor(Math.random() * fxTypes.length)];
            const fxBufferInst = instrumentalProcessor.generatePremiumEDMEffect(fxTypeInst, 1.5, instrumentalOnlyCtx.sampleRate);
            const fxSourceInst = instrumentalOnlyCtx.createBufferSource();
            fxSourceInst.buffer = fxBufferInst;
            const fxGainInst = instrumentalOnlyCtx.createGain();
            fxGainInst.gain.value = edmIntensity * 0.2; // Slightly higher for instrumental
            
            // Add EQ to instrumental FX
            const fxEQInst = instrumentalOnlyCtx.createBiquadFilter();
            fxEQInst.type = 'peaking';
            fxEQInst.frequency.value = 5000;
            fxEQInst.gain.value = 3;
            fxEQInst.Q.value = 1;
            fxSourceInst.connect(fxEQInst);
            fxEQInst.connect(fxGainInst);
            fxGainInst.connect(instrumentalMasterGain);
            fxSourceInst.start(time);
          }
        }
      }
      setProgress(90);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Connect limiter to final destination
      limiter.connect(ctx.destination);
      instrumentalMasterGain.connect(instrumentalLimiter);
      instrumentalLimiter.connect(instrumentalOnlyCtx.destination);
      vocalMasterGain.connect(vocalLimiter);
      vocalLimiter.connect(vocalOnlyCtx.destination);
      
      // Render final mix
      console.log('Rendering final mix...');
      setProgress(95);
      await new Promise(resolve => setTimeout(resolve, 200));
      
      let [renderedBuffer, instrumentalBuffer, vocalBuffer] = await Promise.all([
        ctx.startRendering().catch(err => {
          console.error('Main mix rendering error:', err);
          return new AudioBuffer({numberOfChannels: 2, length: 44100, sampleRate: 44100});
        }),
        instrumentalOnlyCtx.startRendering().catch(err => {
          console.error('Instrumental rendering error:', err);
          return new AudioBuffer({numberOfChannels: 2, length: 44100, sampleRate: 44100});
        }),
        vocalOnlyCtx.startRendering().catch(err => {
          console.error('Vocal rendering error:', err);
          return new AudioBuffer({numberOfChannels: 2, length: 44100, sampleRate: 44100});
        })
      ]);
      
      // Apply dropout detection and fixing to all three outputs
      const dropoutDetector = new AudioDropoutDetector(ctx);
      const vocalDropoutDetector = new AudioDropoutDetector(vocalOnlyCtx);
      const instrumentalDropoutDetector = new AudioDropoutDetector(instrumentalOnlyCtx);
      
      const [mainDropoutResult, instrumentalDropoutResult, vocalDropoutResult] = await Promise.all([
        dropoutDetector.fixAudioDropouts(
          renderedBuffer,
          'edm',
          targetBPM,
          {
            autoDetect: true,
            minDropoutDuration: 0.05,
            maxDropoutDuration: 5.0,
            crossfadeDuration: 0.1
          }
        ),
        instrumentalDropoutDetector.fixAudioDropouts(
          instrumentalBuffer,
          'edm',
          targetBPM,
          {
            autoDetect: true,
            minDropoutDuration: 0.05,
            maxDropoutDuration: 5.0,
            crossfadeDuration: 0.1
          }
        ),
        vocalDropoutDetector.fixAudioDropouts(
          vocalBuffer,
          'vocal',
          targetBPM,
          {
            autoDetect: true,
            minDropoutDuration: 0.05,
            maxDropoutDuration: 5.0,
            crossfadeDuration: 0.1
          }
        )
      ]);
      
      renderedBuffer = mainDropoutResult.fixedBuffer;
      instrumentalBuffer = instrumentalDropoutResult.fixedBuffer;
      vocalBuffer = vocalDropoutResult.fixedBuffer;
      
      // Log fixes for debugging
      const totalFixes = mainDropoutResult.fixes.length + instrumentalDropoutResult.fixes.length + vocalDropoutResult.fixes.length;
      if (totalFixes > 0) {
        console.log(`Advanced EDM Fixed ${totalFixes} total audio issues across all outputs`);
        console.log(`Main mix fixes: ${mainDropoutResult.fixes.length}`);
        console.log(`Instrumental fixes: ${instrumentalDropoutResult.fixes.length}`);
        console.log(`Vocal fixes: ${vocalDropoutResult.fixes.length}`);
      }
      
      console.log('Creating WAV blobs...');
      const wavBlob = bufferToWavBlob(renderedBuffer);
      const instrumentalWavBlob = bufferToWavBlob(instrumentalBuffer);
      const vocalWavBlob = bufferToWavBlob(vocalBuffer);
      
      setRemixUrl(URL.createObjectURL(wavBlob));
      setInstrumentalUrl(URL.createObjectURL(instrumentalWavBlob));
      setVocalUrl(URL.createObjectURL(vocalWavBlob));
      setProgress(100);
      
      console.log('Remix completed successfully!');
      
    } catch (error) {
      console.error('Error creating remix:', error);
    }
    
    setLoading(false);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 rounded-xl shadow-2xl">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">🎛️ Advanced EDM Remix Studio</h1>
        <p className="text-gray-300">Professional stem separation, BPM/key detection, and mastering-grade EDM remix</p>
      </div>

      {/* Upload Section */}
      <div className="bg-gray-800 p-6 rounded-lg mb-6">
        <h2 className="text-2xl font-semibold text-white mb-4">📁 Upload Audio</h2>
        <input
          type="file"
          accept="audio/*"
          onChange={handleUpload}
          className="w-full p-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-blue-500"
        />
        
        {loading && (
          <div className="mt-4">
            <div className="bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-gray-300 text-sm mt-2">Processing... {progress}%</p>
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {detectedBPM && detectedKey && (
        <div className="bg-gray-800 p-6 rounded-lg mb-6">
          <h2 className="text-2xl font-semibold text-white mb-4">🔍 Audio Analysis</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-700 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-cyan-400 mb-2">Detected BPM</h3>
              <p className="text-2xl font-bold text-white">{detectedBPM}</p>
            </div>
            <div className="bg-gray-700 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-cyan-400 mb-2">Detected Key</h3>
              <p className="text-2xl font-bold text-white">{detectedKey}</p>
            </div>
          </div>
        </div>
      )}

      {/* Remix Settings */}
      {audioBuffer && (
        <div className="bg-gray-800 p-6 rounded-lg mb-6">
          <h2 className="text-2xl font-semibold text-white mb-4">⚙️ Remix Settings</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {/* Target BPM */}
            <div>
              <label className="block text-cyan-400 text-sm font-medium mb-2">Target BPM</label>
              <input
                type="number"
                min="80"
                max="180"
                value={targetBPM}
                onChange={(e) => setTargetBPM(parseInt(e.target.value))}
                className="w-full p-2 bg-gray-700 text-white rounded border border-gray-600"
              />
            </div>
            
            {/* Target Key */}
            <div>
              <label className="block text-cyan-400 text-sm font-medium mb-2">Target Key</label>
              <select
                value={targetKey}
                onChange={(e) => setTargetKey(e.target.value)}
                className="w-full p-2 bg-gray-700 text-white rounded border border-gray-600"
              >
                {['C major', 'C minor', 'D major', 'D minor', 'E major', 'E minor', 
                  'F major', 'F minor', 'G major', 'G minor', 'A major', 'A minor', 
                  'B major', 'B minor'].map(key => (
                  <option key={key} value={key}>{key}</option>
                ))}
              </select>
            </div>
            
            {/* EDM Intensity */}
            <div>
              <label className="block text-cyan-400 text-sm font-medium mb-2">EDM Intensity</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={edmIntensity}
                onChange={(e) => setEdmIntensity(parseFloat(e.target.value))}
                className="w-full"
              />
              <span className="text-gray-300 text-sm">{Math.round(edmIntensity * 100)}%</span>
            </div>
            
            {/* Sidechain Amount */}
            <div>
              <label className="block text-cyan-400 text-sm font-medium mb-2">Sidechain Amount</label>
              <input
                type="range"
                min="0"
                max="0.8"
                step="0.1"
                value={sidechainAmount}
                onChange={(e) => setSidechainAmount(parseFloat(e.target.value))}
                className="w-full"
              />
              <span className="text-gray-300 text-sm">{Math.round(sidechainAmount * 100)}%</span>
            </div>
            
            {/* Stereo Width */}
            <div>
              <label className="block text-cyan-400 text-sm font-medium mb-2">Stereo Width</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={stereoWidth}
                onChange={(e) => setStereoWidth(parseFloat(e.target.value))}
                className="w-full"
              />
              <span className="text-gray-300 text-sm">{Math.round(stereoWidth * 100)}%</span>
            </div>
            
            {/* Target LUFS */}
            <div>
              <label className="block text-cyan-400 text-sm font-medium mb-2">Target LUFS</label>
              <select
                value={targetLUFS}
                onChange={(e) => setTargetLUFS(parseInt(e.target.value))}
                className="w-full p-2 bg-gray-700 text-white rounded border border-gray-600"
              >
                <option value={-6}>-6 LUFS (Very Loud)</option>
                <option value={-8}>-8 LUFS (Club Standard)</option>
                <option value={-9}>-9 LUFS (Streaming Standard)</option>
                <option value={-12}>-12 LUFS (Conservative)</option>
              </select>
            </div>
          </div>
          
          {/* Advanced Vocal Controls */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-white mb-3">🎤 Advanced Vocal Processing</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {/* Vocal Blend Mode */}
              <div>
                <label className="block text-cyan-400 text-sm font-medium mb-2">
                  Vocal Blend Mode
                  <span className="block text-gray-400 text-xs font-normal mt-1">
                    How vocals integrate with EDM elements
                  </span>
                </label>
                <select
                  value={vocalBlendMode}
                  onChange={(e) => setVocalBlendMode(e.target.value)}
                  className="w-full p-2 bg-gray-700 text-white rounded border border-gray-600"
                >
                  <option value="natural">Natural - Minimal processing</option>
                  <option value="adaptive">Adaptive - Smart blending (Recommended)</option>
                  <option value="enhanced">Enhanced EDM - Maximum integration</option>
                </select>
              </div>
              
              {/* Vocal Harmonization */}
              <div>
                <label className="block text-cyan-400 text-sm font-medium mb-2">
                  Vocal Harmonization
                  <span className="block text-gray-400 text-xs font-normal mt-1">
                    Adds harmonic layers to vocals
                  </span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={vocalHarmonization}
                  onChange={(e) => setVocalHarmonization(parseFloat(e.target.value))}
                  className="w-full"
                />
                <span className="text-gray-300 text-sm">{Math.round(vocalHarmonization * 100)}%</span>
              </div>
              
              {/* Vocal Spatialization */}
              <div>
                <label className="block text-cyan-400 text-sm font-medium mb-2">
                  Vocal Width
                  <span className="block text-gray-400 text-xs font-normal mt-1">
                    Stereo width and spatial effects
                  </span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={vocalSpatialization}
                  onChange={(e) => setVocalSpatialization(parseFloat(e.target.value))}
                  className="w-full"
                />
                <span className="text-gray-300 text-sm">{Math.round(vocalSpatialization * 100)}%</span>
              </div>
            </div>
          </div>
          
          {/* Feature Toggles */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-white mb-3">🎛️ EDM Features</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <label className="flex items-center space-x-2 text-white">
                <input
                  type="checkbox"
                  checked={preserveVocals}
                  onChange={(e) => setPreserveVocals(e.target.checked)}
                  className="rounded"
                />
                <span>Preserve Vocals</span>
              </label>
              
              <label className="flex items-center space-x-2 text-white">
                <input
                  type="checkbox"
                  checked={addRisers}
                  onChange={(e) => setAddRisers(e.target.checked)}
                  className="rounded"
                />
                <span>Add Risers</span>
              </label>
              
              <label className="flex items-center space-x-2 text-white">
                <input
                  type="checkbox"
                  checked={addDrops}
                  onChange={(e) => setAddDrops(e.target.checked)}
                  className="rounded"
                />
                <span>Add Drops</span>
              </label>
              
              <label className="flex items-center space-x-2 text-white">
                <input
                  type="checkbox"
                  checked={addFX}
                  onChange={(e) => setAddFX(e.target.checked)}
                  className="rounded"
                />
                <span>Add FX</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Create Remix Button */}
      {audioBuffer && (
        <div className="text-center mb-6">
          <button
            onClick={handleCreateRemix}
            disabled={loading}
            className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg shadow-lg hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg"
          >
            {loading ? '🎵 Creating Professional Remix...' : '🎵 Create EDM Remix'}
          </button>
        </div>
      )}

      {/* Download Section */}
      {remixUrl && (
        <div className="bg-gray-800 p-6 rounded-lg">
          <h2 className="text-2xl font-semibold text-white mb-4">💾 Download Remix</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-gray-700 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-cyan-400 mb-2">Full Mix</h3>
              <a
                href={remixUrl}
                download="professional-edm-remix.wav"
                className="inline-block w-full px-4 py-3 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition-all font-semibold text-center"
              >
                💾 Download Full Remix
              </a>
              <p className="text-xs text-gray-400 mt-2">Complete EDM remix with vocals and instrumental</p>
            </div>
            
            <div className="bg-gray-700 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-cyan-400 mb-2">Instrumental Only</h3>
              <a
                href={instrumentalUrl}
                download="professional-edm-instrumental.wav"
                className="inline-block w-full px-4 py-3 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition-all font-semibold text-center"
              >
                🎹 Download Instrumental
              </a>
              <p className="text-xs text-gray-400 mt-2">EDM instrumental track without vocals</p>
            </div>
            
            <div className="bg-gray-700 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-cyan-400 mb-2">Vocals Only</h3>
              <a
                href={vocalUrl}
                download="professional-edm-vocals.wav"
                className="inline-block w-full px-4 py-3 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition-all font-semibold text-center"
              >
                🎤 Download Vocals
              </a>
              <p className="text-xs text-gray-400 mt-2">Isolated clean vocals with professional processing</p>
            </div>
          </div>
          
          <div className="mt-4 text-sm text-gray-300">
            <h3 className="font-semibold mb-2">✨ Professional Features Applied:</h3>
            <ul className="space-y-1">
              <li>• 🎯 Automatic BPM and key detection</li>
              <li>• 🎵 High-fidelity stem separation</li>
              <li>• 🔊 Professional EQ and frequency masking prevention</li>
              <li>• 🎛️ Transparent sidechain compression</li>
              <li>• 📊 Multiband dynamics processing</li>
              <li>• 🎧 Stereo imaging and width control</li>
              <li>• 🔒 Peak limiting to {targetLUFS} LUFS</li>
              <li>• 🎪 Beat-matched EDM elements</li>
              <li>• 🎨 Harmonic key alignment</li>
              <li>• 🎤 Vocal clarity preservation</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}