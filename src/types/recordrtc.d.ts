declare module 'recordrtc' {
  class RecordRTC {
    constructor(stream: MediaStream, options?: RecordRTCOptions);
    startRecording(): void;
    stopRecording(callback?: () => void): void;
    pauseRecording(): void;
    resumeRecording(): void;
    reset(): void;
    destroy(): void;
    getBlob(): Blob;
    toURL(): string;
    save(fileName?: string): void;
    getDataURL(callback: (dataURL: string) => void): void;
    getInternalRecorder(): any;
    initRecorder(callback?: () => void): void;
    setRecordingDuration(duration: number): void;
    clearRecordedData(): void;
    
    state: 'inactive' | 'recording' | 'paused' | 'stopped';
    blob: Blob;
    buffer: ArrayBuffer;
    
    static StereoAudioRecorder: any;
    static MediaStreamRecorder: any;
    static WebAssemblyRecorder: any;
    static CanvasRecorder: any;
    static GifRecorder: any;
    static WhammyRecorder: any;
  }

  interface RecordRTCOptions {
    type?: 'video' | 'audio' | 'canvas' | 'gif';
    mimeType?: string;
    recorderType?: any;
    disableLogs?: boolean;
    numberOfAudioChannels?: number;
    bufferSize?: number;
    sampleRate?: number;
    desiredSampRate?: number;
    video?: HTMLVideoElement;
    canvas?: {
      width: number;
      height: number;
    };
    frameInterval?: number;
    timeSlice?: number;
    ondataavailable?: (blob: Blob) => void;
    checkForInactiveTracks?: boolean;
    onTimeStamp?: (timestamp: number, timestamps: number[]) => void;
  }

  export default RecordRTC;
  export { RecordRTC, RecordRTCOptions };
}
