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
  private baseUrl = 'https://71bd374f-36fa-4dc0-8895-18180dae19ca-music-api.fly.dev';

  async generateMusic(request: GenerateRequest): Promise<GenerateResponse> {
    const response = await fetch(`${this.baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error?.message || 'Failed to start music generation');
    }

    return response.json();
  }

  async getStatus(taskId: string): Promise<StatusResponse> {
    const response = await fetch(`${this.baseUrl}/status?task_id=${encodeURIComponent(taskId)}`);
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error?.message || 'Failed to get generation status');
    }

    return response.json();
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
