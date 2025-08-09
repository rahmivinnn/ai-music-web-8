// Music Generation API Service
interface GenerateRequest {
  prompt: string;
  lyrics?: string;
  instrumental?: boolean;
  num_songs?: number;
}

interface GenerateResponse {
  task_id: string;
}

interface StatusResponse {
  id: string;
  status: 'QUEUED' | 'GENERATING' | 'SUCCESS' | 'FAILED';
  song_paths: string[];
  error_message?: string;
  prompt: string;
}

class MusicGenerationService {
  private baseUrl = import.meta.env.VITE_MUSIC_API_BASE_URL || 'https://ai-musicweb-july.vercel.app';
  private fallbackUrls = [
    import.meta.env.VITE_MUSIC_API_BASE_URL || 'https://ai-musicweb-july.vercel.app',
    import.meta.env.VITE_REMIX_API_BASE_URL || 'https://besuno-music-api.fly.dev'
  ];
  private timeout = 30000; // 30 seconds timeout
  private apiKey = import.meta.env.VITE_MUSIC_AI_API_KEY;
  private sonautoApiKey = import.meta.env.VITE_SONAUTO_API_KEY;

  private async fetchWithTimeout(url: string, options: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  async generateMusic(request: GenerateRequest): Promise<GenerateResponse> {
    const requestOptions = {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        ...(this.sonautoApiKey && { 'X-API-Key': this.sonautoApiKey }),
        'Accept': 'application/json'
      },
      body: JSON.stringify(request),
      mode: 'cors' as RequestMode
    };

    // Try primary URL first, then fallbacks
    for (const baseUrl of this.fallbackUrls) {
      try {
        const response = await this.fetchWithTimeout(`${baseUrl}/generate`, requestOptions);

        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(error?.message || `HTTP ${response.status}: Failed to start music generation`);
        }

        return response.json();
      } catch (error) {
        console.warn(`Failed to connect to ${baseUrl}:`, error);
        
        // If this is the last URL, throw the error
        if (baseUrl === this.fallbackUrls[this.fallbackUrls.length - 1]) {
          if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new Error('Network error: All music generation services are currently unavailable. Please try again later.');
          }
          throw error;
        }
        // Continue to next URL
      }
    }
    
    throw new Error('All music generation services are currently unavailable.');
  }

  async getStatus(taskId: string): Promise<StatusResponse> {
    const requestOptions = {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      },
      mode: 'cors' as RequestMode
    };

    // Try primary URL first, then fallbacks
    for (const baseUrl of this.fallbackUrls) {
      try {
        const response = await this.fetchWithTimeout(`${baseUrl}/status?task_id=${encodeURIComponent(taskId)}`, requestOptions);
        
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(error?.message || `HTTP ${response.status}: Failed to get generation status`);
        }

        return response.json();
      } catch (error) {
        console.warn(`Failed to connect to ${baseUrl}:`, error);
        
        // If this is the last URL, throw the error
        if (baseUrl === this.fallbackUrls[this.fallbackUrls.length - 1]) {
          if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new Error('Network error: All music generation services are currently unavailable. Please try again later.');
          }
          throw error;
        }
        // Continue to next URL
      }
    }
    
    throw new Error('All music generation services are currently unavailable.');
  }

  async generateMusicWithPolling(
    request: GenerateRequest,
    onProgress?: (progress: number, status: string) => void
  ): Promise<string> {
    // Start generation
    const { task_id } = await this.generateMusic(request);
    
    // Poll for completion
    let pollCount = 0;
    const maxPolls = 60; // 5 minutes max (5 seconds * 60)
    
    while (pollCount < maxPolls) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
      pollCount++;
      
      const progress = Math.min(90, pollCount * 15);
      onProgress?.(progress, 'Generating...');
      
      const status = await this.getStatus(task_id);
      
      if (status.status === 'SUCCESS') {
        onProgress?.(100, 'Completed');
        return status.song_paths[0];
      }
      
      if (status.status === 'FAILED') {
        throw new Error(status.error_message || 'Music generation failed');
      }
    }
    
    throw new Error('Generation timeout - please try again');
  }
}

export const musicGenerationService = new MusicGenerationService();
export type { GenerateRequest, StatusResponse };
