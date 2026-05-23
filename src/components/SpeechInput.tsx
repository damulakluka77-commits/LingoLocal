import { type FC, useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface SpeechInputProps {
  onTranscript: (text: string) => void;
  onError: (error: SpeechError) => void;
  language: string;
  isEnabled: boolean;
  /** Compact mode for InputPanel - icon only, custom styling */
  compact?: boolean;
  /** Optional CSS class name for custom styling */
  className?: string;
}

export interface SpeechError {
  code: 'NO_SPEECH' | 'AUDIO_CAPTURE' | 'NETWORK' | 'NOT_ALLOWED';
  message: string;
}

export const SpeechInput: FC<SpeechInputProps> = ({
  onTranscript,
  onError,
  language,
  isEnabled,
  compact = false,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [useFallback, setUseFallback] = useState(false);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Check for Web Speech API support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setUseFallback(true);
    }
  }, []);

  // Initialize speech recognition
  useEffect(() => {
    if (useFallback) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const current = event.resultIndex;
      const transcriptText = event.results[current][0].transcript;
      
      setTranscript(transcriptText);
      
      if (event.results[current].isFinal) {
        onTranscript(transcriptText);
        setIsListening(false);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false);
      
      let errorCode: SpeechError['code'];
      let errorMessage: string;

      switch (event.error) {
        case 'no-speech':
          errorCode = 'NO_SPEECH';
          errorMessage = 'No speech detected. Please try again.';
          break;
        case 'audio-capture':
          errorCode = 'AUDIO_CAPTURE';
          errorMessage = 'Microphone not available. Please check your device.';
          break;
        case 'not-allowed':
          errorCode = 'NOT_ALLOWED';
          errorMessage = 'Microphone permission denied. Please enable it in your browser settings.';
          setPermissionStatus('denied');
          break;
        case 'network':
          errorCode = 'NETWORK';
          errorMessage = 'Network error. Falling back to alternative method.';
          setUseFallback(true);
          break;
        default:
          errorCode = 'AUDIO_CAPTURE';
          errorMessage = 'Speech recognition failed. Please try again.';
      }

      onError({ code: errorCode, message: errorMessage });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [language, onTranscript, onError, useFallback]);

  // Audio level visualization
  const startAudioVisualization = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      setPermissionStatus('granted');
      
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      microphone.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateAudioLevel = () => {
        if (!analyserRef.current) return;
        
        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(average / 255);
        
        animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
      };
      
      updateAudioLevel();
    } catch (error) {
      setPermissionStatus('denied');
      onError({
        code: 'NOT_ALLOWED',
        message: 'Microphone access denied. Please enable it in your browser settings.',
      });
    }
  };

  const stopAudioVisualization = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    setAudioLevel(0);
  };

  const handleStartListening = async () => {
    if (!isEnabled) return;

    if (useFallback) {
      // Fallback to Amazon Polly (would need backend integration)
      onError({
        code: 'NETWORK',
        message: 'Browser speech recognition unavailable. Please use text input.',
      });
      return;
    }

    setTranscript('');
    await startAudioVisualization();
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Failed to start recognition:', error);
        onError({
          code: 'AUDIO_CAPTURE',
          message: 'Failed to start speech recognition. Please try again.',
        });
      }
    }
  };

  const handleStopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    stopAudioVisualization();
    setIsListening(false);
  };

  return (
      <button
        type='button'
        className={`
          h-full px-5 rounded-xl cursor-pointer
          bg-primary dark:bg-accent
          text-white 
        `}
        onClick={isListening ? handleStopListening : handleStartListening}
      >
        {isListening ? (
          <div className={`bg-muted/50 animate-pulse flex p-1 rounded-lg`}>
            <Mic size={20} strokeWidth={1} />
            <span>listening...</span>
          </div>
        ) : (<MicOff size={20} strokeWidth={1} />)}
      </button>
    // <div className={compact ? '' : 'flex flex-col gap-4'}>
    //   <div className={compact ? '' : 'flex items-center gap-4'}>
    //     <Button
    //       onClick={isListening ? handleStopListening : handleStartListening}
    //       disabled={!isEnabled || permissionStatus === 'denied'}
    //       variant={isListening ? 'destructive' : 'default'}
    //       size={compact ? 'icon' : 'lg'}
    //       className={`relative cursor-pointer 
    //         ${compact ? `bg-${isListening ? '' : '[#5c5ea3]'}` : ''}
    //       `}
    //       aria-label={isListening ? 'Stop recording speech input' : 'Start recording speech input'}
    //       aria-pressed={isListening}
    //       aria-describedby="speech-input-description"
    //     >
    //       {compact ? (
    //         isListening ? (
    //           <MicOff className="h-5 w-5 text-white" aria-hidden="true" />
    //         ) : (
    //           <Mic className="h-5 w-5 text-white" aria-hidden="true" />
    //         )
    //       ) : isListening ? (
    //         <>
    //           <MicOff className="mr-2 h-5 w-5" aria-hidden="true" />
    //           Stop Recording
    //         </>
    //       ) : (
    //         <>
    //           <Mic className="mr-2 h-5 w-5" aria-hidden="true" />
    //           Start Recording
    //         </>
    //       )}
    //     </Button>
    //     <span id="speech-input-description" className="sr-only">
    //       {isListening 
    //         ? 'Speech recognition is active. Click to stop recording.' 
    //         : 'Click to start recording speech input for translation.'}
    //     </span>

    //     {!compact && isListening && (
    //       <div className="flex items-center gap-2" role="status" aria-live="polite">
    //         <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
    //         <span className="text-sm text-muted-foreground">Listening...</span>
    //       </div>
    //     )}
    //   </div>

    //   {/* Audio level visualization */}
    //   {!compact && isListening && (
    //     <div 
    //       className="w-full h-2 bg-secondary rounded-full overflow-hidden"
    //       role="progressbar"
    //       aria-label="Audio input level"
    //       aria-valuenow={Math.round(audioLevel * 100)}
    //       aria-valuemin={0}
    //       aria-valuemax={100}
    //     >
    //       <div
    //         className="h-full bg-primary transition-all duration-100"
    //         style={{ width: `${audioLevel * 100}%` }}
    //       />
    //     </div>
    //   )}

    //   {/* Display recognized text */}
    //   {!compact && transcript && (
    //     <Alert role="status" aria-live="polite" aria-atomic="true">
    //       <AlertDescription>
    //         <strong>Recognized:</strong> {transcript}
    //       </AlertDescription>
    //     </Alert>
    //   )}

    //   {/* Permission denied message */}
    //   {!compact && permissionStatus === 'denied' && (
    //     <Alert variant="destructive" role="alert" aria-live="assertive">
    //       <AlertDescription>
    //         Microphone access is required for speech input. Please enable it in your browser settings.
    //       </AlertDescription>
    //     </Alert>
    //   )}

    //   {/* Fallback message */}
    //   {!compact && useFallback && (
    //     <Alert role="status" aria-live="polite">
    //       <AlertDescription>
    //         Speech recognition is not available in your browser. Please use text input instead.
    //       </AlertDescription>
    //     </Alert>
    //   )}
    // </div>
  );
};
