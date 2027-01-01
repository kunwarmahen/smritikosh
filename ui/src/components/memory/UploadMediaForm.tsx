'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, FileUp, Loader2, Upload } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import { useSession } from 'next-auth/react';
import { useUploadMedia, useMediaStatus, useConfirmMediaFacts, useVoiceEnrollmentStatus } from '@/hooks/useMemory';

type MediaCategory = 'voice_note' | 'meeting' | 'document' | 'image';
type ContentType = 'voice_note' | 'meeting_recording' | 'document' | 'receipt' | 'screenshot' | 'whiteboard';
type Step = 'upload' | 'processing' | 'review' | 'success' | 'nothing_found' | 'error';

const IMAGE_SUBTYPES: { value: ContentType; label: string; hint: string }[] = [
  { value: 'receipt', label: 'Receipt', hint: 'What you bought, and where' },
  { value: 'screenshot', label: 'Screenshot', hint: 'What you use and work on' },
  { value: 'whiteboard', label: 'Whiteboard', hint: 'Plans and decisions' },
];

interface UploadMediaFormProps {
  onClose: () => void;
}

export function UploadMediaForm({ onClose }: UploadMediaFormProps) {
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const enrollmentStatus = useVoiceEnrollmentStatus();

  const [step, setStep] = useState<Step>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaCategory, setMediaCategory] = useState<MediaCategory>('voice_note');
  const [imageSubtype, setImageSubtype] = useState<ContentType>('receipt');
  const [contextNote, setContextNote] = useState('');
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [selectedFactIndices, setSelectedFactIndices] = useState<Set<number>>(new Set());
  const [savedCount, setSavedCount] = useState(0);

  const contentType: ContentType =
    mediaCategory === 'image'
      ? imageSubtype
      : mediaCategory === 'meeting'
      ? 'meeting_recording'
      : (mediaCategory as ContentType);

  const uploadMedia = useUploadMedia();
  const mediaStatus = useMediaStatus(mediaId);
  const confirmFacts = useConfirmMediaFacts();

  // Auto-transition when processing completes
  useEffect(() => {
    if (!mediaStatus.data) return;

    const status = mediaStatus.data.status;
    if (status === 'processing') return; // Still processing

    if (status === 'nothing_found') {
      setStep('nothing_found');
    } else if (status === 'failed') {
      setStep('error');
    } else if (status === 'complete') {
      if (mediaStatus.data.facts_pending_review > 0) {
        setSelectedFactIndices(new Set(mediaStatus.data.pending_facts.map((_, i) => i)));
        setStep('review');
      } else {
        setSavedCount(mediaStatus.data.facts_extracted);
        setStep('success');
      }
    }
  }, [mediaStatus.data?.status, mediaStatus.data?.facts_pending_review]);

  const handleFileSelect = (files: FileList | null) => {
    if (files && files[0]) {
      setSelectedFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('border-accent', 'bg-accent-soft');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('border-accent', 'bg-accent-soft');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('border-accent', 'bg-accent-soft');
    handleFileSelect(e.dataTransfer.files);
  };

  const handleSubmitUpload = async () => {
    if (!selectedFile || !session) return;

    const formData = new FormData();
    formData.append('user_id', session.user.id);
    formData.append('app_id', 'default');
    formData.append('content_type', contentType);
    formData.append('context_note', contextNote);
    formData.append('file', selectedFile);

    setStep('processing');
    try {
      const result = await uploadMedia.mutateAsync(formData);
      setMediaId(result.media_id);
    } catch {
      setStep('upload');  // where the reason is shown, with the file still picked
    }
  };

  // What to keep is handed in: the ticks just cleared aren't cleared yet
  // in this render, and "Keep none" would have kept them all.
  const handleConfirmFacts = async (confirmedIndices: number[]) => {
    if (!mediaId || !session) return;

    await confirmFacts.mutateAsync({
      mediaId,
      user_id: session.user.id,
      app_id: 'default',
      confirmed_indices: confirmedIndices,
    });

    const autoSaved = mediaStatus.data?.facts_extracted ?? 0;
    setSavedCount(autoSaved + confirmedIndices.length);
    setStep('success');
  };

  // ── Step: Upload ──────────────────────────────────────────────────────
  if (step === 'upload') {
    return (
      <Dialog title="Add from a file" onClose={onClose} wide>
          <div className="space-y-4">
            {/* Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
              className="border-2 border-dashed border-line rounded-lg p-8 text-center transition-colors cursor-pointer hover:border-ink-3"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp className="h-12 w-12 text-ink-3 mx-auto mb-3" />
              <p className="text-sm font-medium text-ink mb-1">
                {selectedFile ? selectedFile.name : 'Pick a file, or drop one here'}
              </p>
              <p className="text-xs text-ink-3">
                {mediaCategory === 'voice_note'
                  ? 'MP3, WAV, M4A, WebM (max 25 MB)'
                  : mediaCategory === 'meeting'
                  ? 'MP3, WAV, M4A, WebM, MP4 (max 500 MB)'
                  : mediaCategory === 'image'
                  ? 'JPG, PNG, WebP, GIF (max 20 MB)'
                  : 'PDF, TXT, MD, CSV (max 10 MB)'}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                onChange={(e) => handleFileSelect(e.target.files)}
                accept={
                  mediaCategory === 'voice_note' || mediaCategory === 'meeting'
                    ? 'audio/*,video/*'
                    : mediaCategory === 'image'
                    ? 'image/jpeg,image/png,image/gif,image/webp'
                    : '.pdf,.txt,.md,.csv'
                }
                className="hidden"
              />
            </div>

            {/* Category Selector */}
            <div>
              <label className="label">What it is</label>
              <div className="flex gap-2 mt-2 flex-wrap">
                {(
                  [
                    { value: 'voice_note', label: 'Voice note' },
                    { value: 'meeting', label: 'Meeting' },
                    { value: 'document', label: 'Document' },
                    { value: 'image', label: 'Image' },
                  ] as { value: MediaCategory; label: string }[]
                ).map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => {
                      setMediaCategory(value);
                      setSelectedFile(null);
                    }}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      mediaCategory === value
                        ? 'bg-accent text-on-accent'
                        : 'bg-sunk text-ink-2 hover:bg-sunk'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Meeting diarization info */}
            {mediaCategory === 'meeting' && (
              <div className={`rounded-lg px-4 py-3 text-xs ${
                enrollmentStatus.data?.has_embedding
                  ? 'bg-sunk border border-ok text-ok'
                  : 'bg-sunk border border-line text-ink-2'
              }`}>
                {enrollmentStatus.data?.has_embedding ? (
                  <>
                    <p className="font-medium mb-0.5">Your voice is known</p>
                    <p>Only what you say in it is remembered.</p>
                  </>
                ) : enrollmentStatus.data?.enrolled ? (
                  <>
                    <p className="font-medium mb-0.5 text-accent-ink">Your voice sample is kept, but not in use</p>
                    <p>
                      To tell voices apart, this computer needs:{' '}
                      <code className="font-mono bg-line px-1 rounded">pip install resemblyzer</code>
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-medium mb-0.5">Your voice isn't known</p>
                    <p>
                      Everyone in it is read, and only what sounds like you is kept.{' '}
                      <Link
                        href="/dashboard/settings/voice-enrollment"
                        className="text-accent-ink hover:text-accent-ink underline"
                        onClick={onClose}
                      >
                        Record your voice
                      </Link>{' '}
                      to do better.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Image subtype selector */}
            {mediaCategory === 'image' && (
              <div>
                <label className="label">A picture of</label>
                <div className="flex flex-col gap-2 mt-2">
                  {IMAGE_SUBTYPES.map(({ value, label, hint }) => (
                    <button
                      key={value}
                      onClick={() => setImageSubtype(value)}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors text-left ${
                        imageSubtype === value
                          ? 'bg-accent-soft border border-accent text-ink'
                          : 'bg-sunk border border-transparent text-ink-2 hover:bg-sunk'
                      }`}
                    >
                      <span className="font-medium">{label}</span>
                      <span className="text-xs text-ink-3 ml-auto">{hint}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Context Note */}
            <div>
              <label className="label">About it (you can leave it out)</label>
              <textarea aria-label="About it (you can leave it out)"
                value={contextNote}
                onChange={(e) => setContextNote(e.target.value)}
                placeholder="Who is speaking, or what it is about"
                className="input w-full min-h-20 resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-5 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmitUpload}
              disabled={!selectedFile || uploadMedia.isPending}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {uploadMedia.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload
                </>
              )}
            </button>
          </div>

          {uploadMedia.isError && (
            <div className="bg-clay-soft border-t border-clay px-5 py-3 text-sm text-clay">
              {uploadMedia.error?.message || "It wasn't sent. Try again."}
            </div>
          )}
      </Dialog>
    );
  }

  // ── Step: Processing ──────────────────────────────────────────────────
  if (step === 'processing') {
    return (
      <Dialog title="Reading it" onClose={onClose}>
          <Loader2 className="mb-3 h-8 w-8 animate-spin text-accent-ink" />
          <p>A long recording can take a few minutes.</p>
      </Dialog>
    );
  }

  // ── Step: Review ──────────────────────────────────────────────────────
  if (step === 'review' && mediaStatus.data) {
    return (
      <Dialog title="Worth remembering?" onClose={onClose} wide>
          <div className="space-y-4">
            <p className="text-sm text-ink">
              Found {mediaStatus.data.facts_pending_review} thing
              {mediaStatus.data.facts_pending_review !== 1 ? 's' : ''}. Tick what to keep.
            </p>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {mediaStatus.data.pending_facts.map((fact, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-lg bg-sunk hover:bg-sunk cursor-pointer transition-colors group"
                >
                  <input
                    type="checkbox"
                    checked={selectedFactIndices.has(idx)}
                    onChange={(e) => {
                      const newSet = new Set(selectedFactIndices);
                      if (e.target.checked) {
                        newSet.add(idx);
                      } else {
                        newSet.delete(idx);
                      }
                      setSelectedFactIndices(newSet);
                    }}
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink break-words">
                      {fact.content}
                    </p>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <span className="text-xs bg-sunk text-ink px-2 py-0.5 rounded">
                        {fact.category}
                      </span>
                      <span className="text-xs text-ink-3">
                        {Math.round(fact.relevance_score * 100)}% sure it matters
                      </span>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-5 flex justify-end gap-3">
            <button
              onClick={() => handleConfirmFacts([])}
              disabled={confirmFacts.isPending}
              className="btn-secondary"
            >
              Keep none
            </button>
            <button
              onClick={() => handleConfirmFacts([...selectedFactIndices])}
              disabled={selectedFactIndices.size === 0 || confirmFacts.isPending}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {confirmFacts.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Keep {selectedFactIndices.size}
                </>
              )}
            </button>
          </div>
      </Dialog>
    );
  }

  // ── Step: Success ─────────────────────────────────────────────────────
  if (step === 'success') {
    return (
      <Dialog title="Remembered" onClose={onClose}>
          <p className="mb-5">
            Saved {savedCount} fact{savedCount !== 1 ? 's' : ''}
          </p>
          <button
            onClick={onClose}
            className="btn-primary w-full"
          >
            Done
          </button>
      </Dialog>
    );
  }

  // ── Step: Nothing Found ───────────────────────────────────────────────
  if (step === 'nothing_found') {
    return (
      <Dialog title="Nothing to remember in it" onClose={onClose}>
          <p className="mb-5">
            Say a little about the file when you add it, and try again.
          </p>
          <button
            onClick={onClose}
            className="btn-primary w-full"
          >
            Back
          </button>
      </Dialog>
    );
  }

  // ── Step: Error ───────────────────────────────────────────────────────
  if (step === 'error' && mediaStatus.data?.message) {
    return (
      <Dialog title="It couldn't be read" onClose={onClose}>
          <p className="mb-5">
            {mediaStatus.data.message}
          </p>
          <button
            onClick={onClose}
            className="btn-primary w-full"
          >
            Close
          </button>
      </Dialog>
    );
  }

  return null;
}
