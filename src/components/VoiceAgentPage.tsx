import React, { useEffect, useRef, useState } from 'react';
import { loadTemplate, renderTemplate, updateTemplateElements, toggleElementVisibility, addElementClass, removeElementClass } from '../utils/templateUtils';

interface VoiceAgentPageProps {
  status: string;
  error: string | null;
  onDisconnect: () => void;
  onProcessAudio: (audioBlob: Blob) => void;
  webhookUrl?: string;
  onSendText?: (text: string) => void;
}

/**
 * Componente de la página del agente de voz
 * Maneja la interacción de voz a voz con visualización de audio
 */
const VoiceAgentPage: React.FC<VoiceAgentPageProps> = ({
  status,
  error,
  onDisconnect,
  onProcessAudio,
  webhookUrl,
  onSendText
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [responseText, setResponseText] = useState<string>("");
  
  // Referencias para grabación de audio
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);

  // Referencias para visualización de audio
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  // Debug: Monitor audioBlob state changes
  useEffect(() => {
    console.log("audioBlob state changed:", {
      hasBlob: !!audioBlob,
      size: audioBlob?.size,
      type: audioBlob?.type
    });
  }, [audioBlob]);

  /**
   * Inicia la grabación de audio
   */
  const startRecording = async () => {
    try {
      console.log("Starting recording... Current state:", isRecording);
      
      // Clear any existing media recorder
      if (mediaRecorderRef.current) {
        console.log("Cleaning up previous mediaRecorder");
        try {
          mediaRecorderRef.current.stop();
        } catch (e) {
          console.log("Error stopping previous recorder:", e);
        }
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      console.log("Got audio stream:", stream);
      
      // Use a specific MIME type and bitrate for better compatibility
      const options = { 
        mimeType: 'audio/webm;codecs=opus',
        audioBitsPerSecond: 128000
      };
      
      // Try to create with options, fall back to default if not supported
      let mediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, options);
        console.log("MediaRecorder created with options:", options);
      } catch (e) {
        console.warn("MediaRecorder with options not supported, using default:", e);
        mediaRecorder = new MediaRecorder(stream);
      }
      
      console.log("MediaRecorder created:", mediaRecorder, "state:", mediaRecorder.state);
      
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      recordingStartTimeRef.current = Date.now();
      setRecordingDuration(0);

      // Set up data collection
      audioChunksRef.current = [];
      
      // Capture data every second during recording for better reliability
      mediaRecorder.ondataavailable = (event) => {
        console.log("Data available event received, data size:", event.data.size, "bytes");
        if (event.data.size > 0) {
          console.log("Adding audio chunk to collection");
          audioChunksRef.current.push(event.data);
        } else {
          console.warn("Received empty audio data chunk");
        }
      };
      
      // Set timeslice to collect data every 1 second
      const timeslice = 1000; // 1 second

      mediaRecorder.onstop = () => {
        console.log("MediaRecorder onstop event fired");
        console.log("Audio chunks collected:", audioChunksRef.current.length);
        
        if (audioChunksRef.current.length === 0) {
          console.error("No audio chunks collected during recording");
          updateStatusText("Error: No se capturó audio. Intente de nuevo.");
          setIsRecording(false);
          return;
        }
        
        console.log("Creating audio blob...");
        let audioBlob;
        
        try {
          // Create a WAV blob for better compatibility
          audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          console.log("Audio blob created successfully, size:", audioBlob.size, "bytes, type: audio/wav");
          
          // Store the blob in state for processing
          setAudioBlob(audioBlob);
          
          // Stop all tracks
          stream.getTracks().forEach(track => {
            console.log("Stopping track:", track.kind);
            track.stop();
          });
          
          // Calculate final duration
          const finalDuration = Math.round((Date.now() - recordingStartTimeRef.current) / 1000);
          setRecordingDuration(finalDuration);
          
          // Clear interval
          if (durationIntervalRef.current) {
            clearInterval(durationIntervalRef.current);
            durationIntervalRef.current = null;
          }
          
          // Update UI
          setIsRecording(false);
          updateUI();
          updateStatusText(`Recording completed (${finalDuration}s) - Processing automatically...`);
          
          console.log("Recording completed successfully");
          
          // Automatically process the audio using the blob directly
          console.log("Auto-processing audio after recording completion");
          setTimeout(() => {
            console.log("Sending audio blob directly to webhook:", {
              size: audioBlob.size,
              type: audioBlob.type
            });
            sendAudioDataToWebhook(audioBlob);
          }, 500); // Small delay to ensure UI updates
        } catch (error) {
          console.error("Error creating audio blob:", error);
          updateStatusText(`Error creating audio file: ${error.message}`);
          setIsRecording(false);
        }
      };

      // Start recording with timeslice to get data during recording
      console.log("Starting MediaRecorder with timeslice:", timeslice);
      mediaRecorder.start(timeslice);
      setIsRecording(true);
      
      // Start duration counter
      durationIntervalRef.current = setInterval(() => {
        const elapsed = Math.round((Date.now() - recordingStartTimeRef.current) / 1000);
        setRecordingDuration(elapsed);
        updateStatusText(`Recording... ${elapsed}s`);
      }, 1000);
      
      updateUI();
      console.log("Recording started successfully");
    } catch (err: any) {
      console.error("Error starting recording:", err);
      updateStatusText(`Error accessing microphone: ${err.message}`);
    }
  };

  /**
   * Detiene la grabación de audio
   */
  const stopRecording = () => {
    console.log("stopRecording called, current state:", isRecording, "mediaRecorder:", mediaRecorderRef.current?.state);
    
    if (mediaRecorderRef.current) {
      try {
        console.log("Stopping mediaRecorder...");
        
        // Ensure we request data before stopping
        mediaRecorderRef.current.requestData();
        
        // Stop the recorder
        mediaRecorderRef.current.stop();
        console.log("MediaRecorder stop command issued");
        
        // Set isRecording to false immediately to update UI
        setIsRecording(false);
        
        // Clear interval immediately
        if (durationIntervalRef.current) {
          clearInterval(durationIntervalRef.current);
          durationIntervalRef.current = null;
          console.log("Duration interval cleared");
        }
        
        // The rest will be handled in the onstop event
        updateStatusText("Finalizing recording...");
      } catch (err) {
        console.error("Error stopping recording:", err);
        updateStatusText(`Error stopping recording: ${err}`);
        
        // Force reset state in case of error
        setIsRecording(false);
        if (durationIntervalRef.current) {
          clearInterval(durationIntervalRef.current);
          durationIntervalRef.current = null;
        }
      }
    } else {
      console.warn("No mediaRecorder found to stop");
      setIsRecording(false);
    }
  };

  /**
   * Función auxiliar para enviar datos de audio al webhook
   */
  const sendAudioDataToWebhook = async (audioData: Blob): Promise<void> => {
    try {
      console.log("Sending audio data to webhook:", webhookUrl);
      console.log("Audio data details:", {
        size: audioData.size,
        type: audioData.type
      });
      
      updateStatusText("Enviando archivo de audio al webhook...");
      
      // Crear FormData para envío multipart/form-data
      const formData = new FormData();
      
      // Determinar el nombre del archivo basado en el tipo MIME
      let filename = 'recording.webm';
      if (audioData.type.includes('wav')) {
        filename = 'recording.wav';
      } else if (audioData.type.includes('mp3')) {
        filename = 'recording.mp3';
      } else if (audioData.type.includes('ogg')) {
        filename = 'recording.ogg';
      }
      
      // Agregar el archivo de audio al FormData
      formData.append('audio', audioData, filename);
      
      // Agregar metadatos adicionales
      formData.append('filename', filename);
      formData.append('timestamp', new Date().toISOString());
      formData.append('duration', recordingDuration.toString());
      formData.append('fileSize', audioData.size.toString());
      
      console.log("FormData prepared with fields:", {
        audio: `${filename} (${audioData.size} bytes)`,
        filename,
        timestamp: new Date().toISOString(),
        duration: recordingDuration,
        fileSize: audioData.size
      });
      
      // Enviar POST request con FormData
      const response = await fetch(webhookUrl!, {
        method: 'POST',
        body: formData,
      });

      console.log("Webhook response received:", {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });

      if (!response.ok) {
        throw new Error(`Error del webhook: ${response.status} ${response.statusText}`);
      }
      
      // Procesar respuesta del webhook
      try {
        const result = await response.json();
        console.log("Webhook response JSON:", result);
        
        // Extraer el campo 'output' que contiene las expresiones para el avatar
        if (result.output) {
          const responseScript = result.output;
          console.log("=== VOICE AGENT RESPONSE FROM N8N ===");
          console.log("Output key value:", responseScript);
          console.log("Script length:", responseScript.length);
          console.log("Script preview:", responseScript.substring(0, 100) + (responseScript.length > 100 ? "..." : ""));
          console.log("=== END VOICE AGENT RESPONSE ===");
          
          // Mostrar el script en la interfaz
          setResponseText(responseScript);
          updateStatusText(`Voice response received: "${responseScript}"`);
          
          // Simulate AI speaking with audio visualization
          simulateAISpeaking(responseScript);
          
          // Send the script to the voice agent (if needed)
          if (onSendText) {
            console.log("Sending script to voice agent:", responseScript);
            onSendText(responseScript);
          }
        } else {
          console.log("No 'output' key found in webhook response");
          console.log("Available keys:", Object.keys(result));
          updateStatusText(`Audio sent successfully, but 'output' field not found`);
        }
        
      } catch (jsonErr: any) {
        console.log("Response is not JSON, getting as text");
        const textResponse = await response.text();
        console.log("Webhook response text:", textResponse);
        updateStatusText(`Audio sent successfully: ${textResponse}`);
        
        // Si la respuesta es texto plano, tratarla como script
        if (textResponse && textResponse.trim()) {
          setResponseText(textResponse);
          updateStatusText(`Response received: "${textResponse}"`);
          simulateAISpeaking(textResponse);
        }
      }
      
    } catch (err: any) {
      console.error("Error sending audio data to webhook:", err);
      updateStatusText(`Error sending audio: ${err.message}`);
    }
  };

  /**
   * Simula el habla del AI con visualización de audio
   */
  const simulateAISpeaking = (text: string) => {
    console.log("Simulating AI speaking:", text);
    setIsSpeaking(true);
    updateResponseStatus("AI is speaking...");
    
    // Simulate speaking duration based on text length
    const speakingDuration = Math.max(3000, text.length * 50); // Minimum 3 seconds
    
    // Start audio visualization
    startAudioVisualization();
    
    // Stop speaking after duration
    setTimeout(() => {
      setIsSpeaking(false);
      updateResponseStatus("Ready to respond");
      stopAudioVisualization();
    }, speakingDuration);
  };

  /**
   * Inicia la visualización de audio
   */
  const startAudioVisualization = () => {
    console.log("Starting audio visualization");
    
    // Create audio context if not exists
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    // Create analyser node
    if (!analyserRef.current) {
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
    }
    
    // Start animation loop
    const animate = () => {
      if (isSpeaking) {
        updateAudioVisualization();
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };
    
    animate();
  };

  /**
   * Actualiza la visualización de audio
   */
  const updateAudioVisualization = () => {
    if (!analyserRef.current || !containerRef.current) return;
    
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    
    // Update visual elements based on audio data
    const dots = containerRef.current.querySelectorAll('.audio-dot');
    dots.forEach((dot, index) => {
      const intensity = dataArray[index % dataArray.length] / 255;
      const scale = 0.5 + (intensity * 1.5); // Scale from 0.5 to 2
      const opacity = 0.3 + (intensity * 0.7); // Opacity from 0.3 to 1
      
      (dot as HTMLElement).style.transform = `scale(${scale})`;
      (dot as HTMLElement).style.opacity = opacity.toString();
    });
  };

  /**
   * Detiene la visualización de audio
   */
  const stopAudioVisualization = () => {
    console.log("Stopping audio visualization");
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    
    // Reset visual elements
    if (containerRef.current) {
      const dots = containerRef.current.querySelectorAll('.audio-dot');
      dots.forEach((dot) => {
        (dot as HTMLElement).style.transform = 'scale(0.5)';
        (dot as HTMLElement).style.opacity = '0.3';
      });
    }
  };

  /**
   * Actualiza la interfaz de usuario según el estado actual
   */
  const updateUI = () => {
    console.log("updateUI called with audioBlob:", !!audioBlob, "isRecording:", isRecording);
    if (!containerRef.current) return;

    // Actualizar botón de grabación
    const recordingButton = containerRef.current.querySelector('#recording-button');
    if (recordingButton) {
      if (isRecording) {
        recordingButton.textContent = '⏹️';
        addElementClass(containerRef.current, 'recording-button', 'recording');
      } else {
        recordingButton.textContent = '🎤';
        removeElementClass(containerRef.current, 'recording-button', 'recording');
      }
    }

    // Actualizar estado de grabación
    const recordingStatus = containerRef.current.querySelector('#recording-status');
    if (recordingStatus) {
      if (isRecording) {
        recordingStatus.textContent = `Recording... ${recordingDuration}s (Click to stop)`;
      } else if (audioBlob) {
        recordingStatus.textContent = `Recording completed (${recordingDuration}s). Click to record again.`;
      } else {
        recordingStatus.textContent = 'Click to start speaking';
      }
    }
  };

  /**
   * Actualiza el texto de estado
   */
  const updateStatusText = (text: string) => {
    if (!containerRef.current) return;
    updateTemplateElements(containerRef.current, {
      'status-text': text
    });
  };

  /**
   * Actualiza el estado de respuesta
   */
  const updateResponseStatus = (text: string) => {
    if (!containerRef.current) return;
    updateTemplateElements(containerRef.current, {
      'response-status-text': text
    });
  };

  /**
   * Inicializa el acceso al micrófono
   */
  const initializeMicrophone = async () => {
    try {
      console.log("Initializing microphone access...");
      
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      console.log("Microphone access granted");
      
      // Stop the stream immediately - we just needed permission
      stream.getTracks().forEach(track => {
        track.stop();
      });
      
      // Update status to show microphone is ready
      updateStatusText("Microphone ready - Click to start speaking");
      updateResponseStatus("Ready to respond");
      
    } catch (err: any) {
      console.error("Error accessing microphone:", err);
      updateStatusText(`Microphone access denied: ${err.message}`);
      updateResponseStatus("Microphone not available");
    }
  };

  /**
   * Limpia los recursos de grabación
   */
  const cleanupRecording = () => {
    console.log("Cleaning up recording resources");
    
    // Stop any active recording
    if (mediaRecorderRef.current && isRecording) {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.log("Error stopping mediaRecorder during cleanup:", e);
      }
    }
    
    // Clear interval
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
    
    // Stop audio visualization
    stopAudioVisualization();
    
    // Reset state
    setIsRecording(false);
  };

  /**
   * Carga la plantilla y configura los eventos
   */
  useEffect(() => {
    const loadVoiceAgentTemplate = async () => {
      if (containerRef.current) {
        try {
          console.log("Loading voice agent template...");
          const templateHtml = await loadTemplate('/templates/voice-agent-page.html');
          renderTemplate(containerRef.current, templateHtml);
          
          // Configurar eventos
          const disconnectButton = containerRef.current.querySelector('#disconnect-button');
          const recordingButton = containerRef.current.querySelector('#recording-button');

          if (disconnectButton) {
            disconnectButton.addEventListener('click', onDisconnect);
          }

          if (recordingButton) {
            recordingButton.addEventListener('click', (e) => {
              e.preventDefault();
              console.log("Recording button clicked, isRecording state:", isRecording);
              
              // Use the button text content as a reliable indicator
              const button = e.currentTarget as HTMLButtonElement;
              const isCurrentlyRecording = button.textContent === '⏹️';
              
              console.log("Button content:", button.textContent, "isCurrentlyRecording:", isCurrentlyRecording);
              
              if (isCurrentlyRecording) {
                console.log("Stopping recording based on button state");
                stopRecording();
              } else {
                console.log("Starting recording based on button state");
                startRecording();
              }
            });
          }

          // Initial UI update
          updateUI();
          updateStatusText(status);
          
          // Auto-start microphone access
          console.log("Auto-starting microphone access...");
          initializeMicrophone();
        } catch (error) {
          console.error('Error cargando plantilla del agente de voz:', error);
        }
      }
    };

    loadVoiceAgentTemplate();
    
    // Cleanup function when component unmounts
    return () => {
      cleanupRecording();
    };
  }, []);

  /**
   * Actualiza la UI cuando cambia el estado de grabación
   */
  useEffect(() => {
    console.log("UI update effect triggered. isRecording:", isRecording, "audioBlob:", !!audioBlob, "duration:", recordingDuration);
    updateUI();
  }, [isRecording, audioBlob, recordingDuration]);

  /**
   * Actualiza el estado y los errores
   */
  useEffect(() => {
    if (containerRef.current) {
      // Actualizar estado
      updateStatusText(status);

      // Mostrar/ocultar errores
      toggleElementVisibility(containerRef.current, 'voice-agent-error-container', !!error);
      if (error) {
        updateTemplateElements(containerRef.current, {
          'voice-agent-error-message': error
        });
      }

      // Mostrar/ocultar transcripción
      toggleElementVisibility(containerRef.current, 'transcript-container', !!transcript);
      if (transcript) {
        updateTemplateElements(containerRef.current, {
          'transcript-text': `"${transcript}"`
        });
      }

      // Mostrar/ocultar respuesta
      toggleElementVisibility(containerRef.current, 'response-transcript-container', !!responseText);
      if (responseText) {
        updateTemplateElements(containerRef.current, {
          'response-transcript-text': `"${responseText}"`
        });
      }
    }
  }, [status, error, transcript, responseText]);

  return <div ref={containerRef} />;
};

export default VoiceAgentPage;
