# Music AI API Documentation

Dokumentasi lengkap untuk API Music AI yang digunakan dalam proyek frontend React TypeScript ini.

## Base URL
```
http://localhost:8080
```

## Overview
API ini menyediakan dua layanan utama:
1. **Music Generation** - Membuat musik baru berdasarkan prompt teks
2. **Music Remixing** - Meremix file audio yang sudah ada dengan prompt teks

---

## Endpoints

### 1. Generate Music

#### `POST /generate`

Membuat musik baru berdasarkan prompt yang diberikan.

**Request Body:**
```typescript
interface GenerateRequest {
  prompt: string;           // Deskripsi musik yang diinginkan (required)
  lyrics?: string;          // Lirik untuk musik (opsional)
  instrumental?: boolean;   // Apakah musik instrumental (opsional, default: false)
  num_songs?: number;       // Jumlah lagu yang akan dibuat (opsional, default: 1)
}
```

**Request Example:**
```json
{
  "prompt": "upbeat electronic dance music with heavy bass",
  "lyrics": "Dancing through the night, feeling so alive",
  "instrumental": false,
  "num_songs": 1
}
```

**Response:**
```typescript
interface GenerateResponse {
  task_id: string;  // ID task untuk polling status
}
```

**Response Example:**
```json
{
  "task_id": "task_12345abcdef"
}
```

**Status Codes:**
- `200 OK` - Request berhasil dikirim
- `400 Bad Request` - Parameter request tidak valid
- `500 Internal Server Error` - Error pada server

---

### 2. Get Generation Status

#### `GET /status?task_id={task_id}`

Mengecek status dari task generation musik.

**Query Parameters:**
- `task_id` (string, required) - ID task dari response generate

**Response:**
```typescript
interface StatusResponse {
  id: string;                                    // ID task
  status: 'QUEUED' | 'GENERATING' | 'SUCCESS' | 'FAILED';  // Status task
  song_paths: string[];                          // Array URL file musik (kosong jika belum selesai)
  error_message?: string;                        // Pesan error jika status FAILED
  prompt: string;                                // Prompt yang digunakan
}
```

**Response Example (In Progress):**
```json
{
  "id": "task_12345abcdef",
  "status": "GENERATING",
  "song_paths": [],
  "prompt": "upbeat electronic dance music with heavy bass"
}
```

**Response Example (Success):**
```json
{
  "id": "task_12345abcdef",
  "status": "SUCCESS",
  "song_paths": ["https://storage.example.com/song_12345.mp3"],
  "prompt": "upbeat electronic dance music with heavy bass"
}
```

**Response Example (Failed):**
```json
{
  "id": "task_12345abcdef",
  "status": "FAILED",
  "song_paths": [],
  "error_message": "Failed to generate music: Invalid prompt",
  "prompt": "upbeat electronic dance music with heavy bass"
}
```

**Status Codes:**
- `200 OK` - Status berhasil diambil
- `404 Not Found` - Task ID tidak ditemukan
- `500 Internal Server Error` - Error pada server

---

### 3. Create Remix

#### `POST /remix`

Membuat remix dari file audio yang sudah ada dengan prompt baru.

**Content-Type:** `multipart/form-data`

**Form Data:**
- `prompt` (string, required) - Deskripsi remix yang diinginkan
- `file` (File, required) - File audio untuk diremix

**File Requirements:**
- **Format yang didukung:** MP3, WAV, OGG
- **Ukuran maksimal:** 32MB
- **MIME types:** `audio/mpeg`, `audio/wav`, `audio/mp3`, `audio/ogg`

**Response:**
```typescript
interface RemixResponse {
  success: boolean;        // Status berhasil atau tidak
  job_id: string;         // ID job untuk polling status
  sonauto_task_id: string; // ID task internal
  message: string;        // Pesan response
}
```

**Response Example:**
```json
{
  "success": true,
  "job_id": "job_67890xyz",
  "sonauto_task_id": "sonauto_task_12345",
  "message": "Remix job created successfully"
}
```

**Status Codes:**
- `200 OK` - Remix job berhasil dibuat
- `400 Bad Request` - File tidak valid atau parameter salah
- `413 Payload Too Large` - File terlalu besar
- `415 Unsupported Media Type` - Format file tidak didukung
- `500 Internal Server Error` - Error pada server

---

### 4. Get Remix Job Status

#### `GET /musicai/job/{job_id}`

Mengecek status dari job remix musik.

**Path Parameters:**
- `job_id` (string, required) - ID job dari response create remix

**Response:**
```typescript
interface JobResponse {
  id: string;                   // ID job
  app: string;                  // Nama aplikasi
  name: string;                 // Nama job
  batchName?: string | null;    // Nama batch (opsional)
  metadata: {
    created_by: string;         // Pembuat job
    type: string;               // Tipe job
  };
  workflow: string;             // Workflow yang digunakan
  workflowParams: {
    basesound: string;          // Parameter base sound
    edm: string;                // Parameter EDM
  };
  status: 'QUEUED' | 'STARTED' | 'SUCCEEDED' | 'FAILED';  // Status job
  result?: {
    result: string;             // URL hasil remix (jika sukses)
  };
  error?: string | null;        // Pesan error (jika gagal)
  createdAt: string;           // Timestamp dibuat (ISO 8601)
  startedAt: string;           // Timestamp dimulai (ISO 8601)
  completedAt: string;         // Timestamp selesai (ISO 8601)
}
```

**Response Example (In Progress):**
```json
{
  "id": "job_67890xyz",
  "app": "musicai",
  "name": "remix_task",
  "batchName": null,
  "metadata": {
    "created_by": "user_123",
    "type": "audio_remix"
  },
  "workflow": "remix_workflow",
  "workflowParams": {
    "basesound": "uploaded_audio.mp3",
    "edm": "electronic_style"
  },
  "status": "STARTED",
  "createdAt": "2025-07-15T10:30:00Z",
  "startedAt": "2025-07-15T10:30:05Z",
  "completedAt": "2025-07-15T10:35:00Z"
}
```

**Response Example (Success):**
```json
{
  "id": "job_67890xyz",
  "app": "musicai",
  "name": "remix_task",
  "batchName": null,
  "metadata": {
    "created_by": "user_123",
    "type": "audio_remix"
  },
  "workflow": "remix_workflow",
  "workflowParams": {
    "basesound": "uploaded_audio.mp3",
    "edm": "electronic_style"
  },
  "status": "SUCCEEDED",
  "result": {
    "result": "https://storage.example.com/remix_67890xyz.mp3"
  },
  "error": null,
  "createdAt": "2025-07-15T10:30:00Z",
  "startedAt": "2025-07-15T10:30:05Z",
  "completedAt": "2025-07-15T10:35:00Z"
}
```

**Response Example (Failed):**
```json
{
  "id": "job_67890xyz",
  "app": "musicai",
  "name": "remix_task",
  "batchName": null,
  "metadata": {
    "created_by": "user_123",
    "type": "audio_remix"
  },
  "workflow": "remix_workflow",
  "workflowParams": {
    "basesound": "uploaded_audio.mp3",
    "edm": "electronic_style"
  },
  "status": "FAILED",
  "result": null,
  "error": "Failed to process audio file: Unsupported format",
  "createdAt": "2025-07-15T10:30:00Z",
  "startedAt": "2025-07-15T10:30:05Z",
  "completedAt": "2025-07-15T10:32:00Z"
}
```

**Status Codes:**
- `200 OK` - Status berhasil diambil
- `404 Not Found` - Job ID tidak ditemukan
- `500 Internal Server Error` - Error pada server

---

## Status Flow

### Music Generation Flow
1. `POST /generate` → Mendapat `task_id`
2. Polling `GET /status?task_id={task_id}` hingga status bukan `QUEUED` atau `GENERATING`
3. Status `SUCCESS` → File musik tersedia di `song_paths[0]`
4. Status `FAILED` → Cek `error_message` untuk detail error

**Status Progression:**
```
QUEUED → GENERATING → SUCCESS/FAILED
```

### Music Remix Flow
1. `POST /remix` → Mendapat `job_id`
2. Polling `GET /musicai/job/{job_id}` hingga status bukan `QUEUED` atau `STARTED`
3. Status `SUCCEEDED` → File remix tersedia di `result.result`
4. Status `FAILED` → Cek `error` untuk detail error

**Status Progression:**
```
QUEUED → STARTED → SUCCEEDED/FAILED
```

---

## Error Handling

### Common Error Responses

**400 Bad Request:**
```json
{
  "error": "Invalid request parameters",
  "message": "Prompt is required and must be a non-empty string"
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found",
  "message": "Task ID not found"
}
```

**413 Payload Too Large:**
```json
{
  "error": "File too large",
  "message": "File size exceeds 32MB limit"
}
```

**415 Unsupported Media Type:**
```json
{
  "error": "Unsupported file format",
  "message": "Only MP3, WAV, and OGG files are supported"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Internal server error",
  "message": "An unexpected error occurred"
}
```

### Frontend Error Handling Function

```typescript
function handleApiError(error: any): string {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
}
```

---

## File Validation

### Audio File Requirements
- **Supported formats:** MP3, WAV, OGG
- **Maximum size:** 32MB
- **MIME types:** `audio/mpeg`, `audio/wav`, `audio/mp3`, `audio/ogg`

### Validation Function
```typescript
function validateAudioFile(file: File): { valid: boolean; error?: string } {
  const validTypes = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/ogg'];
  const maxSize = 32 * 1024 * 1024; // 32MB

  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Please select a valid audio file (MP3, WAV, OGG)' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'File size must be less than 32MB' };
  }

  return { valid: true };
}
```

---

## Polling Strategy

### Recommended Polling Intervals
- **Music Generation:** 5 detik
- **Music Remix:** 10 detik

### Implementation Example

```typescript
const pollGeneration = async (taskId: string): Promise<string> => {
  while (true) {
    const status = await apiClient.getStatus(taskId);
    
    if (status.status === 'SUCCESS') {
      return status.song_paths[0];
    }
    
    if (status.status === 'FAILED') {
      throw new Error(status.error_message || 'Generation failed');
    }
    
    await sleep(5000); // Wait 5 seconds
  }
};

const pollJob = async (jobId: string): Promise<string> => {
  while (true) {
    const job = await apiClient.getJobStatus(jobId);
    
    if (job.status === 'SUCCEEDED') {
      return job.result?.result || '';
    }
    
    if (job.status === 'FAILED') {
      throw new Error(job.error || 'Remix failed');
    }
    
    await sleep(10000); // Wait 10 seconds
  }
};
```

---

## Rate Limiting

API ini mungkin memiliki rate limiting. Implementasi yang direkomendasikan:
- Gunakan exponential backoff jika mendapat error 429
- Batasi jumlah request concurrent
- Implementasi retry mechanism dengan delay

---

## Security Considerations

1. **File Upload Security:**
   - Validasi file type dan size di frontend
   - Server harus memvalidasi ulang file yang diupload
   - Scan file untuk malware jika diperlukan

2. **Input Validation:**
   - Sanitasi prompt input
   - Batasi panjang prompt yang masuk akal
   - Validasi parameter numerik

3. **Authentication:**
   - API saat ini tidak memiliki authentication
   - Pertimbangkan untuk menambahkan API key atau token based auth

---

## Usage Examples

### Complete Music Generation Flow

```typescript
import { apiClient } from './utils/api';

async function generateMusic(prompt: string) {
  try {
    // 1. Start generation
    const { task_id } = await apiClient.generateMusic({ prompt });
    
    // 2. Poll for completion
    while (true) {
      const status = await apiClient.getStatus(task_id);
      
      if (status.status === 'SUCCESS') {
        return status.song_paths[0];
      }
      
      if (status.status === 'FAILED') {
        throw new Error(status.error_message);
      }
      
      await sleep(5000);
    }
  } catch (error) {
    console.error('Music generation failed:', error);
    throw error;
  }
}
```

### Complete Music Remix Flow

```typescript
async function remixMusic(prompt: string, file: File) {
  try {
    // 1. Validate file
    const validation = validateAudioFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    
    // 2. Start remix
    const { job_id } = await apiClient.createRemix(prompt, file);
    
    // 3. Poll for completion
    while (true) {
      const job = await apiClient.getJobStatus(job_id);
      
      if (job.status === 'SUCCEEDED') {
        return job.result?.result;
      }
      
      if (job.status === 'FAILED') {
        throw new Error(job.error);
      }
      
      await sleep(10000);
    }
  } catch (error) {
    console.error('Music remix failed:', error);
    throw error;
  }
}
```

---

## TypeScript Types Reference

```typescript
// Request Types
interface GenerateRequest {
  prompt: string;
  lyrics?: string;
  instrumental?: boolean;
  num_songs?: number;
}

// Response Types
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
  batchName?: string | null;
  metadata: {
    created_by: string;
    type: string;
  };
  workflow: string;
  workflowParams: {
    basesound: string;
    edm: string;
  };
  status: 'QUEUED' | 'STARTED' | 'SUCCEEDED' | 'FAILED';
  result?: {
    result: string;
  };
  error?: string | null;
  createdAt: string;
  startedAt: string;
  completedAt: string;
}

// State Types
interface MusicGeneratorState {
  loading: boolean;
  audioUrl: string | null;
  error: string | null;
  progress: string;
}

interface MusicRemixerState {
  loading: boolean;
  remixUrl: string | null;
  error: string | null;
  progress: string;
}
```

---

## Changelog

### Version 1.0.0 (Current)
- Music generation endpoint
- Music remix endpoint
- Status polling endpoints
- File upload support
- Error handling
- TypeScript type definitions

---

## Support

Untuk pertanyaan atau masalah terkait API, silakan hubungi tim development atau buat issue di repository proyek.
