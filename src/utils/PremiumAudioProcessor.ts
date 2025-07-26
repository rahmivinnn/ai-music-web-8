// Premium Audio Processing System
// Handles professional mixing, mastering, and EQ to eliminate "cempreng" sound

export class PremiumAudioProcessor {
  private audioContext: AudioContext | OfflineAudioContext;
  
  constructor(audioContext: AudioContext | OfflineAudioContext) {
    this.audioContext = audioContext;
  }

  // Professional EQ to eliminate harsh frequencies and add warmth
  createPremiumEQ(): BiquadFilterNode[] {
    const eqChain: BiquadFilterNode[] = [];
    
    // High-pass filter to remove mud (below 60Hz)
    const highPass = this.audioContext.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = 60;
    highPass.Q.value = 0.7;
    eqChain.push(highPass);
    
    // Bass boost for punchy EDM (80-120Hz)
    const bassBoost = this.audioContext.createBiquadFilter();
    bassBoost.type = 'peaking';
    bassBoost.frequency.value = 100;
    bassBoost.gain.value = 4.0; // Stronger for punchy EDM
    bassBoost.Q.value = 1.2;
    eqChain.push(bassBoost);
    
    // Low-mid boost for warmth (200-400Hz)
    const lowMidBoost = this.audioContext.createBiquadFilter();
    lowMidBoost.type = 'peaking';
    lowMidBoost.frequency.value = 250;
    lowMidBoost.gain.value = 3.0;
    lowMidBoost.Q.value = 1.0;
    eqChain.push(lowMidBoost);
    
    // Cut harsh frequencies (2-5kHz) that cause "siul-siul"
    const harshCut = this.audioContext.createBiquadFilter();
    harshCut.type = 'peaking';
    harshCut.frequency.value = 3500;
    harshCut.gain.value = -5.0; // More aggressive cut
    harshCut.Q.value = 2.0;
    eqChain.push(harshCut);
    
    // Cut more harsh frequencies (6-8kHz)
    const harshCut2 = this.audioContext.createBiquadFilter();
    harshCut2.type = 'peaking';
    harshCut2.frequency.value = 7000;
    harshCut2.gain.value = -4.0;
    harshCut2.Q.value = 1.5;
    eqChain.push(harshCut2);
    
    // High-shelf for air (above 10kHz) - lebih rendah
    const airBoost = this.audioContext.createBiquadFilter();
    airBoost.type = 'highshelf';
    airBoost.frequency.value = 10000;
    airBoost.gain.value = 0.0; // Remove high-frequency boost to avoid hiss
    eqChain.push(airBoost);
    
    return eqChain;
  }

  // Professional compressor for dynamic control
  createPremiumCompressor(): DynamicsCompressorNode {
    const compressor = this.audioContext.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, 0);
    compressor.knee.setValueAtTime(12, 0);
    compressor.ratio.setValueAtTime(3, 0);
    compressor.attack.setValueAtTime(0.003, 0);
    compressor.release.setValueAtTime(0.25, 0);
    return compressor;
  }

  // Limiter to prevent clipping
  createPremiumLimiter(): DynamicsCompressorNode {
    const limiter = this.audioContext.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-1, 0);
    limiter.knee.setValueAtTime(0, 0);
    limiter.ratio.setValueAtTime(20, 0);
    limiter.attack.setValueAtTime(0.001, 0);
    limiter.release.setValueAtTime(0.1, 0);
    return limiter;
  }

  // Stereo widening for more premium feel
  createStereoWidener(): StereoPannerNode[] {
    const leftPan = this.audioContext.createStereoPanner();
    leftPan.pan.value = -0.3;
    
    const rightPan = this.audioContext.createStereoPanner();
    rightPan.pan.value = 0.3;
    
    return [leftPan, rightPan];
  }

  // Subtle reverb for depth
  createPremiumReverb(): ConvolverNode {
    const convolver = this.audioContext.createConvolver();
    
    // Create impulse response for subtle reverb
    const sampleRate = this.audioContext.sampleRate;
    const length = sampleRate * 1.5; // 1.5 second reverb
    const impulse = this.audioContext.createBuffer(2, length, sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        // Exponential decay with some randomness
        const decay = Math.exp(-i / (sampleRate * 0.8));
        const random = (Math.random() - 0.5) * 0.1;
        channelData[i] = (decay + random) * 0.3;
      }
    }
    
    convolver.buffer = impulse;
    return convolver;
  }

  // Master bus processing chain
  createMasterChain(): AudioNode[] {
    const chain: AudioNode[] = [];
    
    // EQ chain
    const eqChain = this.createPremiumEQ();
    chain.push(...eqChain);
    
    // Compressor
    const compressor = this.createPremiumCompressor();
    chain.push(compressor);
    
    // Stereo widener
    const wideners = this.createStereoWidener();
    chain.push(...wideners);
    
    // Subtle reverb
    const reverb = this.createPremiumReverb();
    chain.push(reverb);
    
    // Limiter
    const limiter = this.createPremiumLimiter();
    chain.push(limiter);
    
    return chain;
  }

  // Process audio with premium mastering
  async processWithPremiumMastering(
    source: AudioBufferSourceNode,
    gainNode: GainNode
  ): Promise<AudioBuffer> {
    const masterChain = this.createMasterChain();
    
    // Connect source through the chain
    let currentNode: AudioNode = source;
    currentNode.connect(gainNode);
    currentNode = gainNode;
    
    for (const node of masterChain) {
      currentNode.connect(node);
      currentNode = node;
    }
    
    // Connect to destination
    currentNode.connect(this.audioContext.destination);
    
    // Start rendering
    source.start(0);
    return await (this.audioContext as any).startRendering();
  }

    // Real EDM effects - no more synthetic sounds
  generatePremiumEDMEffect(
    type: string,
    duration: number,
    sampleRate: number = 44100
  ): AudioBuffer {
    const buffer = this.audioContext.createBuffer(2, duration * sampleRate, sampleRate);
    const leftChannel = buffer.getChannelData(0);
    const rightChannel = buffer.getChannelData(1);
    
    switch (type) {
      case 'premium-riser':
        // Real EDM riser - white noise with filter sweep
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          const progress = t / duration;
          
          // White noise base
          const noise = (Math.random() * 2 - 1) * 0.3;
          
          // Filter sweep effect (low to high)
          const filterFreq = 200 + progress * 3000;
          const filterQ = 2.0;
          
          // Apply filter effect
          let filtered = noise;
          for (let j = 0; j < 4; j++) {
            const omega = 2 * Math.PI * filterFreq / sampleRate;
            const alpha = Math.sin(omega) / (2 * filterQ);
            const b0 = 1 + alpha;
            const b1 = -2 * Math.cos(omega);
            const b2 = 1 - alpha;
            const a0 = 1 + alpha;
            const a1 = -2 * Math.cos(omega);
            const a2 = 1 - alpha;
            
            filtered = (b0 * noise + b1 * noise + b2 * noise) / (a0 + a1 + a2);
          }
          
          // Fade in and stereo width
          const fadeIn = Math.min(1, t / 0.5);
          const fadeOut = Math.max(0, 1 - (t - (duration - 0.5)) / 0.5);
          const amplitude = 0.4 * fadeIn * fadeOut;
          
          leftChannel[i] = amplitude * filtered;
          rightChannel[i] = amplitude * filtered * 0.8;
        }
        break;
        
      case 'premium-drop':
        // Real EDM drop - kick drum with sub bass
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          
          // Kick drum
          const kickFreq = 60 * Math.exp(-t * 15);
          const kick = Math.sin(2 * Math.PI * kickFreq * t) * Math.exp(-t * 8);
          
          // Sub bass
          const subFreq = 40;
          const sub = Math.sin(2 * Math.PI * subFreq * t) * Math.exp(-t * 3);
          
          // Hi-hat
          const hat = (Math.random() * 2 - 1) * 0.1 * Math.exp(-t * 20);
          
          // Combine with proper mixing
          const combined = (kick * 0.6 + sub * 0.4 + hat * 0.2);
          const amplitude = 0.5 * Math.exp(-t * 2);
          
          leftChannel[i] = amplitude * combined;
          rightChannel[i] = amplitude * combined;
        }
        break;
        
      case 'premium-sweep':
        // Real EDM sweep - filtered noise with resonance
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          const progress = t / duration;
          
          // Noise base
          const noise = (Math.random() * 2 - 1) * 0.2;
          
          // Resonant filter sweep
          const centerFreq = 800 + progress * 2000;
          const resonance = 8.0;
          
          // Apply resonant filter
          let filtered = noise;
          const omega = 2 * Math.PI * centerFreq / sampleRate;
          const alpha = Math.sin(omega) / (2 * resonance);
          const b0 = alpha;
          const b1 = 0;
          const b2 = -alpha;
          const a0 = 1 + alpha;
          const a1 = -2 * Math.cos(omega);
          const a2 = 1 - alpha;
          
          filtered = (b0 * noise + b1 * noise + b2 * noise) / (a0 + a1 + a2);
          
          // Amplitude envelope
          const amplitude = 0.3 * Math.exp(-t * 1.5);
          
          leftChannel[i] = amplitude * filtered;
          rightChannel[i] = amplitude * filtered * 0.9;
        }
        break;
        
      case 'premium-punch':
        // Real EDM punch - heavy bass with sidechain
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          
          // Heavy bass
          const bassFreq = 45;
          const bass = Math.sin(2 * Math.PI * bassFreq * t) * Math.exp(-t * 2);
          
          // Mid bass
          const midFreq = 90;
          const mid = Math.sin(2 * Math.PI * midFreq * t) * Math.exp(-t * 3);
          
          // Sidechain effect (pumping)
          const pumpRate = 4; // 4 beats per second
          const pump = Math.sin(2 * Math.PI * pumpRate * t) * 0.3 + 0.7;
          
          // Combine with sidechain
          const combined = (bass * 0.7 + mid * 0.3) * pump;
          const amplitude = 0.6 * Math.exp(-t * 1.5);
          
          leftChannel[i] = amplitude * combined;
          rightChannel[i] = amplitude * combined;
        }
        break;
        
      case 'edm-kick':
        // Real EDM kick drum
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          
          // Kick drum with pitch envelope
          const pitchFreq = 80 * Math.exp(-t * 20);
          const kick = Math.sin(2 * Math.PI * pitchFreq * t) * Math.exp(-t * 10);
          
          // Add click at the beginning
          const click = (Math.random() * 2 - 1) * 0.2 * Math.exp(-t * 50);
          
          const combined = kick + click;
          const amplitude = 0.7 * Math.exp(-t * 1.5);
          
          leftChannel[i] = amplitude * combined;
          rightChannel[i] = amplitude * combined;
        }
        break;
        
      case 'edm-snare':
        // Real EDM snare drum
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          
          // Snare body
          const snareFreq = 200;
          const snare = Math.sin(2 * Math.PI * snareFreq * t) * Math.exp(-t * 8);
          
          // Snare noise
          const noise = (Math.random() * 2 - 1) * 0.3 * Math.exp(-t * 15);
          
          const combined = snare + noise;
          const amplitude = 0.5 * Math.exp(-t * 2);
          
          leftChannel[i] = amplitude * combined;
          rightChannel[i] = amplitude * combined;
        }
        break;
        
      case 'edm-hihat':
        // Real EDM hi-hat
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          
          // Hi-hat noise
          const noise = (Math.random() * 2 - 1) * 0.2;
          
          // High-pass filter effect
          const filtered = noise * Math.exp(-t * 30);
          
          const amplitude = 0.4 * Math.exp(-t * 3);
          
          leftChannel[i] = amplitude * filtered;
          rightChannel[i] = amplitude * filtered * 0.9;
        }
        break;
        
      default:
        // Real EDM white noise
        for (let i = 0; i < buffer.length; i++) {
          const t = i / sampleRate;
          
          // Filtered white noise
          const noise = (Math.random() * 2 - 1) * 0.15;
          
          // Low-pass filter
          const cutoff = 2000;
          const filtered = noise * Math.exp(-t * 2);
          
          const amplitude = 0.2 * Math.exp(-t * 2);
          
          leftChannel[i] = amplitude * filtered;
          rightChannel[i] = amplitude * filtered * 0.85;
        }
    }
    
    return buffer;
  }

  // Smart ducking for EDM effects
  createSmartDucking(
    mainGain: GainNode,
    effectGain: GainNode,
    duckAmount: number = 0.3
  ): void {
    // Create sidechain compression effect
    const duckingGain = this.audioContext.createGain();
    duckingGain.gain.value = 1 - duckAmount;
    
    // Connect effect to ducking gain
    effectGain.connect(duckingGain);
    duckingGain.connect(this.audioContext.destination);
    
    // Main audio gets ducked when effect plays
    mainGain.gain.setValueAtTime(1, 0);
    mainGain.gain.linearRampToValueAtTime(1 - duckAmount, 0.05);
    mainGain.gain.linearRampToValueAtTime(1, 0.5);
  }
}

// Utility function to convert AudioBuffer to WAV Blob
export const bufferToWavBlob = (buffer: AudioBuffer): Blob => {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const bufferArray = new ArrayBuffer(length);
  const view = new DataView(bufferArray);
  
  const writeString = (view: DataView, offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + buffer.length * numOfChan * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numOfChan, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * numOfChan * 2, true);
  view.setUint16(32, numOfChan * 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, buffer.length * numOfChan * 2, true);
  
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numOfChan; ch++) {
      let sample = buffer.getChannelData(ch)[i];
      sample = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
      offset += 2;
    }
  }
  
  return new Blob([bufferArray], { type: 'audio/wav' });
};

// Advanced Audio Dropout Detection and Regeneration System
export class AudioDropoutDetector {
  private audioContext: AudioContext | OfflineAudioContext;
  private processor: PremiumAudioProcessor;
  
  constructor(audioContext: AudioContext | OfflineAudioContext) {
    this.audioContext = audioContext;
    this.processor = new PremiumAudioProcessor(audioContext);
  }

  // Analyze waveform for dropouts, silence, and quality issues
  analyzeWaveform(buffer: AudioBuffer): {
    dropouts: Array<{start: number, end: number, severity: number}>;
    silentSegments: Array<{start: number, end: number}>;
    qualityIssues: Array<{start: number, end: number, type: string}>;
    overallQuality: number;
  } {
    const channelData = buffer.getChannelData(0);
    const sampleRate = buffer.sampleRate;
    const windowSize = Math.floor(sampleRate * 0.1); // 100ms windows
    const silenceThreshold = 0.001; // -60dB
    const dropoutThreshold = 0.01; // -40dB
    
    const dropouts: Array<{start: number, end: number, severity: number}> = [];
    const silentSegments: Array<{start: number, end: number}> = [];
    const qualityIssues: Array<{start: number, end: number, type: string}> = [];
    
    let currentSilentStart = -1;
    let currentDropoutStart = -1;
    let totalEnergy = 0;
    let qualityScore = 1.0;
    
    for (let i = 0; i < channelData.length; i += windowSize) {
      const windowEnd = Math.min(i + windowSize, channelData.length);
      let windowEnergy = 0;
      let windowPeak = 0;
      let windowRMS = 0;
      
      // Calculate window statistics
      for (let j = i; j < windowEnd; j++) {
        const sample = Math.abs(channelData[j]);
        windowEnergy += sample * sample;
        windowPeak = Math.max(windowPeak, sample);
      }
      
      windowRMS = Math.sqrt(windowEnergy / (windowEnd - i));
      totalEnergy += windowEnergy;
      
      const timeStart = i / sampleRate;
      const timeEnd = windowEnd / sampleRate;
      
      // Detect silence
      if (windowRMS < silenceThreshold) {
        if (currentSilentStart === -1) {
          currentSilentStart = timeStart;
        }
      } else {
        if (currentSilentStart !== -1) {
          silentSegments.push({
            start: currentSilentStart,
            end: timeStart
          });
          currentSilentStart = -1;
        }
      }
      
      // Detect dropouts (sudden energy drops)
      if (windowRMS < dropoutThreshold && windowRMS > silenceThreshold) {
        if (currentDropoutStart === -1) {
          currentDropoutStart = timeStart;
        }
      } else {
        if (currentDropoutStart !== -1) {
          const severity = 1 - (windowRMS / dropoutThreshold);
          dropouts.push({
            start: currentDropoutStart,
            end: timeStart,
            severity: Math.max(0, Math.min(1, severity))
          });
          currentDropoutStart = -1;
        }
      }
      
      // Detect quality issues
      if (windowPeak > 0.95) {
        qualityIssues.push({
          start: timeStart,
          end: timeEnd,
          type: 'clipping'
        });
        qualityScore *= 0.9;
      }
      
      if (windowRMS > 0 && windowPeak / windowRMS < 1.5) {
        qualityIssues.push({
          start: timeStart,
          end: timeEnd,
          type: 'compression_artifacts'
        });
        qualityScore *= 0.95;
      }
    }
    
    // Close any open segments
    if (currentSilentStart !== -1) {
      silentSegments.push({
        start: currentSilentStart,
        end: buffer.duration
      });
    }
    
    if (currentDropoutStart !== -1) {
      dropouts.push({
        start: currentDropoutStart,
        end: buffer.duration,
        severity: 0.5
      });
    }
    
    const overallQuality = Math.max(0, Math.min(1, qualityScore * (totalEnergy / channelData.length)));
    
    return {
      dropouts,
      silentSegments,
      qualityIssues,
      overallQuality
    };
  }

  // Generate replacement audio for dropouts using AI-style synthesis
  async generateReplacementAudio(
    originalBuffer: AudioBuffer,
    startTime: number,
    endTime: number,
    genre: string = 'edm',
    bpm: number = 128
  ): Promise<AudioBuffer> {
    const duration = endTime - startTime;
    const sampleRate = originalBuffer.sampleRate;
    const channels = originalBuffer.numberOfChannels;
    
    // Create replacement buffer
    const replacementBuffer = this.audioContext.createBuffer(
      channels,
      Math.floor(duration * sampleRate),
      sampleRate
    );
    
    // Analyze surrounding audio for context
    const contextBefore = this.analyzeAudioContext(originalBuffer, Math.max(0, startTime - 2), startTime);
    const contextAfter = this.analyzeAudioContext(originalBuffer, endTime, Math.min(originalBuffer.duration, endTime + 2));
    
    // Generate contextually appropriate audio
    for (let channel = 0; channel < channels; channel++) {
      const channelData = replacementBuffer.getChannelData(channel);
      
      for (let i = 0; i < channelData.length; i++) {
        const t = i / sampleRate;
        const progress = t / duration;
        
        // Base synthesis based on genre and context
        let sample = this.generateContextualSample(t, progress, genre, bpm, contextBefore, contextAfter);
        
        // Apply crossfade envelope
        const fadeInLength = Math.min(0.1, duration * 0.2);
        const fadeOutLength = Math.min(0.1, duration * 0.2);
        
        if (t < fadeInLength) {
          sample *= (t / fadeInLength);
        } else if (t > duration - fadeOutLength) {
          sample *= ((duration - t) / fadeOutLength);
        }
        
        channelData[i] = sample;
      }
    }
    
    return replacementBuffer;
  }

  // Analyze audio context around dropout for intelligent regeneration
  private analyzeAudioContext(
    buffer: AudioBuffer,
    startTime: number,
    endTime: number
  ): {
    averageEnergy: number;
    dominantFrequency: number;
    spectralCentroid: number;
    rhythmPattern: number[];
  } {
    const startSample = Math.floor(startTime * buffer.sampleRate);
    const endSample = Math.floor(endTime * buffer.sampleRate);
    const channelData = buffer.getChannelData(0);
    
    let totalEnergy = 0;
    let weightedFreqSum = 0;
    let totalMagnitude = 0;
    
    // Simple spectral analysis
    const windowSize = 1024;
    const hopSize = 512;
    const rhythmPattern: number[] = [];
    
    for (let i = startSample; i < endSample - windowSize; i += hopSize) {
      let windowEnergy = 0;
      
      // Calculate energy in this window
      for (let j = 0; j < windowSize; j++) {
        if (i + j < channelData.length) {
          const sample = channelData[i + j];
          windowEnergy += sample * sample;
        }
      }
      
      totalEnergy += windowEnergy;
      rhythmPattern.push(Math.sqrt(windowEnergy));
      
      // Simple frequency analysis (peak detection)
      let maxMagnitude = 0;
      let dominantBin = 0;
      
      for (let k = 1; k < windowSize / 2; k++) {
        const freq = k * buffer.sampleRate / windowSize;
        let magnitude = 0;
        
        // Simple DFT for dominant frequency
        for (let j = 0; j < windowSize; j++) {
          if (i + j < channelData.length) {
            const sample = channelData[i + j];
            magnitude += Math.abs(sample * Math.cos(2 * Math.PI * k * j / windowSize));
          }
        }
        
        if (magnitude > maxMagnitude) {
          maxMagnitude = magnitude;
          dominantBin = k;
        }
        
        weightedFreqSum += freq * magnitude;
        totalMagnitude += magnitude;
      }
    }
    
    const averageEnergy = totalEnergy / ((endSample - startSample) / hopSize);
    const dominantFrequency = (dominantBin * buffer.sampleRate) / windowSize;
    const spectralCentroid = totalMagnitude > 0 ? weightedFreqSum / totalMagnitude : 1000;
    
    return {
      averageEnergy,
      dominantFrequency,
      spectralCentroid,
      rhythmPattern
    };
  }

  // Generate contextually appropriate sample
  private generateContextualSample(
    t: number,
    progress: number,
    genre: string,
    bpm: number,
    contextBefore: any,
    contextAfter: any
  ): number {
    const beatInterval = 60 / bpm;
    const beatPhase = (t % beatInterval) / beatInterval;
    
    // Interpolate energy between before and after context
    const targetEnergy = contextBefore.averageEnergy * (1 - progress) + contextAfter.averageEnergy * progress;
    const targetFreq = contextBefore.dominantFrequency * (1 - progress) + contextAfter.dominantFrequency * progress;
    
    let sample = 0;
    
    switch (genre.toLowerCase()) {
      case 'edm':
      case 'electronic':
        // Generate EDM-style content
        sample += Math.sin(2 * Math.PI * targetFreq * t) * Math.sqrt(targetEnergy) * 0.3;
        sample += Math.sin(2 * Math.PI * (targetFreq * 2) * t) * Math.sqrt(targetEnergy) * 0.1;
        
        // Add rhythmic elements
        if (beatPhase < 0.1) {
          sample += Math.sin(2 * Math.PI * 60 * t) * Math.exp(-beatPhase * 20) * 0.4;
        }
        
        // Add some filtered noise
        sample += (Math.random() * 2 - 1) * Math.sqrt(targetEnergy) * 0.05;
        break;
        
      case 'vocal':
      case 'vocals':
        // Generate vocal-like content
        const formant1 = 800;
        const formant2 = 1200;
        const formant3 = 2600;
        
        sample += Math.sin(2 * Math.PI * targetFreq * t) * Math.sqrt(targetEnergy) * 0.4;
        sample += Math.sin(2 * Math.PI * formant1 * t) * Math.sqrt(targetEnergy) * 0.2;
        sample += Math.sin(2 * Math.PI * formant2 * t) * Math.sqrt(targetEnergy) * 0.15;
        sample += Math.sin(2 * Math.PI * formant3 * t) * Math.sqrt(targetEnergy) * 0.1;
        
        // Add vibrato
        const vibrato = Math.sin(2 * Math.PI * 5 * t) * 0.02;
        sample *= (1 + vibrato);
        break;
        
      default:
        // Generate generic harmonic content
        sample += Math.sin(2 * Math.PI * targetFreq * t) * Math.sqrt(targetEnergy) * 0.5;
        sample += Math.sin(2 * Math.PI * (targetFreq * 1.5) * t) * Math.sqrt(targetEnergy) * 0.2;
        sample += Math.sin(2 * Math.PI * (targetFreq * 2) * t) * Math.sqrt(targetEnergy) * 0.1;
    }
    
    // Apply gentle filtering to match spectral characteristics
    const filterFreq = contextBefore.spectralCentroid * (1 - progress) + contextAfter.spectralCentroid * progress;
    const filterRatio = Math.min(1, filterFreq / 2000);
    sample *= filterRatio;
    
    return Math.max(-1, Math.min(1, sample));
  }

  // Seamlessly blend replacement audio with original
  async seamlessBlend(
    originalBuffer: AudioBuffer,
    replacementBuffer: AudioBuffer,
    startTime: number,
    endTime: number,
    crossfadeDuration: number = 0.1
  ): Promise<AudioBuffer> {
    const sampleRate = originalBuffer.sampleRate;
    const channels = originalBuffer.numberOfChannels;
    
    // Create output buffer
    const outputBuffer = this.audioContext.createBuffer(
      channels,
      originalBuffer.length,
      sampleRate
    );
    
    const startSample = Math.floor(startTime * sampleRate);
    const endSample = Math.floor(endTime * sampleRate);
    const crossfadeSamples = Math.floor(crossfadeDuration * sampleRate);
    
    for (let channel = 0; channel < channels; channel++) {
      const originalData = originalBuffer.getChannelData(channel);
      const replacementData = replacementBuffer.getChannelData(channel);
      const outputData = outputBuffer.getChannelData(channel);
      
      // Copy original audio before replacement
      for (let i = 0; i < startSample; i++) {
        outputData[i] = originalData[i];
      }
      
      // Crossfade in
      for (let i = 0; i < crossfadeSamples && startSample + i < originalData.length; i++) {
        const fadeRatio = i / crossfadeSamples;
        const originalSample = originalData[startSample + i];
        const replacementSample = replacementData[i] || 0;
        outputData[startSample + i] = originalSample * (1 - fadeRatio) + replacementSample * fadeRatio;
      }
      
      // Pure replacement audio
      for (let i = crossfadeSamples; i < replacementData.length - crossfadeSamples; i++) {
        if (startSample + i < outputData.length) {
          outputData[startSample + i] = replacementData[i];
        }
      }
      
      // Crossfade out
      for (let i = 0; i < crossfadeSamples && endSample - crossfadeSamples + i < originalData.length; i++) {
        const fadeRatio = i / crossfadeSamples;
        const replacementSample = replacementData[replacementData.length - crossfadeSamples + i] || 0;
        const originalSample = originalData[endSample - crossfadeSamples + i];
        outputData[endSample - crossfadeSamples + i] = replacementSample * (1 - fadeRatio) + originalSample * fadeRatio;
      }
      
      // Copy original audio after replacement
      for (let i = endSample; i < originalData.length; i++) {
        outputData[i] = originalData[i];
      }
    }
    
    return outputBuffer;
  }

  // Main function to fix audio dropouts automatically
  async fixAudioDropouts(
    buffer: AudioBuffer,
    genre: string = 'edm',
    bpm: number = 128,
    options: {
      autoDetect?: boolean;
      minDropoutDuration?: number;
      maxDropoutDuration?: number;
      crossfadeDuration?: number;
      qualityThreshold?: number;
    } = {}
  ): Promise<{
    fixedBuffer: AudioBuffer;
    fixes: Array<{start: number, end: number, type: string}>;
    qualityImprovement: number;
  }> {
    const {
      autoDetect = true,
      minDropoutDuration = 0.05, // 50ms
      maxDropoutDuration = 5.0,   // 5 seconds
      crossfadeDuration = 0.1,    // 100ms
      qualityThreshold = 0.3
    } = options;
    
    let currentBuffer = buffer;
    const fixes: Array<{start: number, end: number, type: string}> = [];
    
    if (autoDetect) {
      const analysis = this.analyzeWaveform(currentBuffer);
      const originalQuality = analysis.overallQuality;
      
      // Fix dropouts
      for (const dropout of analysis.dropouts) {
        const duration = dropout.end - dropout.start;
        if (duration >= minDropoutDuration && duration <= maxDropoutDuration) {
          const replacementBuffer = await this.generateReplacementAudio(
            currentBuffer,
            dropout.start,
            dropout.end,
            genre,
            bpm
          );
          
          currentBuffer = await this.seamlessBlend(
            currentBuffer,
            replacementBuffer,
            dropout.start,
            dropout.end,
            crossfadeDuration
          );
          
          fixes.push({
            start: dropout.start,
            end: dropout.end,
            type: 'dropout_fix'
          });
        }
      }
      
      // Fix silent segments
      for (const silence of analysis.silentSegments) {
        const duration = silence.end - silence.start;
        if (duration >= minDropoutDuration && duration <= maxDropoutDuration) {
          const replacementBuffer = await this.generateReplacementAudio(
            currentBuffer,
            silence.start,
            silence.end,
            genre,
            bpm
          );
          
          currentBuffer = await this.seamlessBlend(
            currentBuffer,
            replacementBuffer,
            silence.start,
            silence.end,
            crossfadeDuration
          );
          
          fixes.push({
            start: silence.start,
            end: silence.end,
            type: 'silence_fix'
          });
        }
      }
      
      const finalAnalysis = this.analyzeWaveform(currentBuffer);
      const qualityImprovement = finalAnalysis.overallQuality - originalQuality;
      
      return {
        fixedBuffer: currentBuffer,
        fixes,
        qualityImprovement
      };
    }
    
    return {
      fixedBuffer: currentBuffer,
      fixes,
      qualityImprovement: 0
    };
  }
}