'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Radio } from "lucide-react";
import { PageHead } from "@/components/layout/Shell";
import { useSession } from 'next-auth/react';
import { useVoiceEnrollmentStatus, useEnrollVoice, useDeleteVoiceEnrollment } from '@/hooks/useMemory';

const MAX_RECORD_SECONDS = 30;

type RecordState = 'idle' | 'recording' | 'recorded' | 'uploading' | 'done' | 'error';

export default function VoiceEnrollmentPage() {
  const { data: session } = useSession();
  const enrollmentStatus = useVoiceEnrollmentStatus();
  const enrollVoice = useEnrollVoice();
  const deleteEnrollment = useDeleteVoiceEnrollment();

  const [recordState, setRecordState] = useState<RecordState>('idle');
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORD_SECONDS);
  const [errorMsg, setErrorMsg] = useState('');
  const [waveformData, setWaveformData] = useState<number[]>(Array(40).fill(2));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recordedBlobRef = useRef<Blob | null>(null);

  // Animate waveform during recording
  const animateWaveform = useCallback(() => {
    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const buf = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(buf);

    // Downsample to 40 bars
    const barCount = 40;
    const step = Math.floor(buf.length / barCount);
    const bars = Array.from({ length: barCount }, (_, i) => {
      const slice = buf.slice(i * step, (i + 1) * step);
      const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
      return Math.max(2, Math.round((avg / 255) * 64));
    });

    setWaveformData(bars);
    animFrameRef.current = requestAnimationFrame(animateWaveform);
  }, []);

  const stopAnimation = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setWaveformData(Array(40).fill(2));
  }, []);

  const stopRecording = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    stopAnimation();
    mediaRecorderRef.current?.stop();
  }, [stopAnimation]);

  const startRecording = useCallback(async () => {
    try {
      setErrorMsg('');
      chunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Set up Web Audio for waveform
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        recordedBlobRef.current = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        setRecordState('recorded');
      };

      recorder.start(100);
      setRecordState('recording');
      setSecondsLeft(MAX_RECORD_SECONDS);
      animFrameRef.current = requestAnimationFrame(animateWaveform);

      // Auto-stop after MAX_RECORD_SECONDS
      let remaining = MAX_RECORD_SECONDS;
      timerRef.current = setInterval(() => {
        remaining -= 1;
        setSecondsLeft(remaining);
        if (remaining <= 0) stopRecording();
      }, 1000);
    } catch (err) {
      setErrorMsg("The browser didn't allow the microphone. Allow it for this page, then try again. Away from this computer, it needs an https address.");
      setRecordState('error');
    }
  }, [animateWaveform, stopRecording]);

  const handleUpload = async () => {
    if (!recordedBlobRef.current || !session) return;
    setRecordState('uploading');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('app_id', 'default');
    formData.append('file', recordedBlobRef.current, 'enrollment.webm');

    try {
      await enrollVoice.mutateAsync(formData);
      setRecordState('done');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "It wasn't kept. Try again.");
      setRecordState('error');
    }
  };

  const handleDelete = async () => {
    await deleteEnrollment.mutateAsync();
    setRecordState('idle');
    setSecondsLeft(MAX_RECORD_SECONDS);
    recordedBlobRef.current = null;
  };

  const handleReRecord = () => {
    recordedBlobRef.current = null;
    setRecordState('idle');
    setSecondsLeft(MAX_RECORD_SECONDS);
    setErrorMsg('');
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopAnimation();
    };
  }, [stopAnimation]);

  const isEnrolled = enrollmentStatus.data?.enrolled ?? false;
  const hasEmbedding = enrollmentStatus.data?.has_embedding ?? false;

  return (
    <div className="max-w-2xl">
      <PageHead title="Your voice">
        Read aloud for 30 seconds. In a recorded meeting, only what you said is then remembered.
      </PageHead>

      <div className="boxed mb-6 flex flex-wrap items-center justify-between gap-3">
        {enrollmentStatus.isLoading ? "Looking…" : isEnrolled ? (
          <>
            <div>
              <b>{hasEmbedding ? "Your voice is known" : "Your sample is kept, but not in use"}</b>
              <p className="text-xs text-ink-2">
                {hasEmbedding
                  ? enrollmentStatus.data?.enrolled_at && `Since ${new Date(enrollmentStatus.data.enrolled_at).toLocaleDateString()}`
                  : <>This computer needs one more program to tell voices apart: <code>pip install resemblyzer</code></>}
              </p>
            </div>
            <button onClick={handleDelete} disabled={deleteEnrollment.isPending} className="btn-danger">
              {deleteEnrollment.isPending ? "Deleting…" : "Delete it"}
            </button>
          </>
        ) : "Your voice isn't known yet."}
      </div>

      <div className="card">
        <h3 className="section-heading mb-4">{isEnrolled ? "Record it again" : "Record it"}</h3>

        {/* Waveform visualiser */}
        <div className="flex items-end justify-center gap-0.5 h-16 mb-5 bg-sunk rounded-lg px-4 py-2">
          {waveformData.map((h, i) => (
            <div
              key={i}
              className={`w-1.5 rounded-sm transition-all duration-75 ${
                recordState === 'recording' ? 'bg-accent' : 'bg-ink-3'
              }`}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        {/* Recording controls */}
        <div className="flex items-center justify-center gap-4">
          {recordState === 'idle' && (
            <button
              onClick={startRecording}
              className="btn-primary"
            >
              Start recording
            </button>
          )}

          {recordState === 'recording' && (
            <>
              <div className="flex items-center gap-2 text-sm text-clay">
                <Radio className="h-4 w-4 animate-pulse" />
                Recording, {secondsLeft} seconds left
              </div>
              <button
                onClick={stopRecording}
                className="btn-danger"
              >
                Stop
              </button>
            </>
          )}

          {recordState === 'recorded' && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleReRecord}
                className="btn-secondary"
              >
                Record again
              </button>
              <button
                onClick={handleUpload}
                className="btn-primary"
              >
                Keep it
              </button>
            </div>
          )}

          {recordState === 'uploading' && (
            <div className="flex items-center gap-2 text-sm text-ink-3">
              <Loader2 className="h-4 w-4 animate-spin text-accent-ink" />
              Learning your voice…
            </div>
          )}

          {recordState === 'done' && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-ok">
                Your voice is known now
              </div>
              <button
                onClick={handleReRecord}
                className="btn-secondary"
              >
                Record again
              </button>
            </div>
          )}

          {recordState === 'error' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-clay">
                {errorMsg || 'Something went wrong'}
              </div>
              <button
                onClick={handleReRecord}
                className="btn-secondary"
              >
                Try again
              </button>
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-ink-2">Read anything you like: a page of a book, or your plans for today.</p>
      </div>
    </div>
  );
}
