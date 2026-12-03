import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  FileImage,
  ImagePlus,
  Send,
  Sprout,
  Upload,
  X,
} from 'lucide-react';
import { TopBar, type ActiveTab } from './components/TopBar';
import { LeftContextRail } from './components/LeftContextRail';
import {
  DiagnosticMessageCard,
  type ChatMessage,
} from './components/DiagnosticMessageCard';
import { NpkReferenceView } from './components/NpkReferenceView';
import { SpecimenGalleryView } from './components/SpecimenGalleryView';
import type { SpecimenSample } from './data/agriReferenceData';
import type { DiagnosticReport } from './utils/agriPolicy';
import {
  processSpecimenAsset,
  processUploadedImageFile,
  type AttachedImage,
} from './utils/clientImageProcessor';
import { formatFileSize, formatMimeBadge } from './utils/imageFile';

interface PendingRetryPayload {
  prompt: string;
  image: AttachedImage | null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lastPayload, setLastPayload] = useState<PendingRetryPayload | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length > 0 || isLoading) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isLoading]);

  const handleFileSelection = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const processed = await processUploadedImageFile(file);
      setAttachedImage(processed);
      textareaRef.current?.focus();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to process the selected image file.',
      );
    }
  }, []);

  const handleAttachSpecimen = useCallback(async (specimen: SpecimenSample) => {
    setUploadError(null);
    setActiveTab('chat');
    try {
      const processed = await processSpecimenAsset(specimen.imagePath, specimen.fileName);
      setAttachedImage(processed);
      setInputText(specimen.suggestedPrompt);
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 40);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not attach sample specimen image.',
      );
    }
  }, []);

  const submitConsultation = useCallback(
    async (overridePrompt?: string, overrideImage?: AttachedImage | null) => {
      if (isLoading) return;

      const textToSend = (overridePrompt !== undefined ? overridePrompt : inputText).trim();
      const imageToSend = overrideImage !== undefined ? overrideImage : attachedImage;

      if (!textToSend && !imageToSend) {
        setUploadError(
          'Enter a fertilizer or plant health question, or upload a plant image first.',
        );
        return;
      }

      setUploadError(null);
      setActiveTab('chat');

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: textToSend,
        image: imageToSend
          ? {
              fileName: imageToSend.fileName,
              mimeType: imageToSend.mimeType,
              originalMimeType: imageToSend.originalMimeType,
              sizeBytes: imageToSend.sizeBytes,
              previewUrl: imageToSend.previewUrl,
              previewable: imageToSend.previewable,
              convertedToPng: imageToSend.convertedToPng,
            }
          : undefined,
      };

      const historySnapshot = messages
        .filter((m) => !m.error)
        .slice(-8)
        .map((m) => ({
          role: m.role,
          text: m.report ? `${m.report.title}: ${m.report.summary}` : m.text,
        }));

      setLastPayload({ prompt: textToSend, image: imageToSend });
      setMessages((prev) => [...prev, userMessage]);

      if (overridePrompt === undefined) {
        setInputText('');
      }
      if (overrideImage === undefined) {
        setAttachedImage(null);
      }

      setIsLoading(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: textToSend,
            history: historySnapshot,
            image: imageToSend
              ? {
                  base64: imageToSend.base64,
                  mimeType: imageToSend.mimeType,
                  fileName: imageToSend.fileName,
                }
              : null,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          report?: DiagnosticReport;
          error?: string;
        };

        if (!res.ok || !data.report) {
          throw new Error(
            data.error || `Server returned status ${res.status}. Please try again.`,
          );
        }

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: data.report.summary,
          report: data.report,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err) {
        const errorText =
          err instanceof Error
            ? err.message
            : 'Unable to reach the agronomy diagnostic service.';
        const errorMessage: ChatMessage = {
          id: `error-${Date.now()}`,
          role: 'assistant',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: '',
          error: errorText,
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    },
    [attachedImage, inputText, isLoading, messages],
  );

  const handleRetryLast = useCallback(() => {
    if (!lastPayload || isLoading) return;
    setMessages((prev) => prev.filter((m, idx) => !(idx === prev.length - 1 && m.error)));
    void submitConsultation(lastPayload.prompt, lastPayload.image);
  }, [isLoading, lastPayload, submitConsultation]);

  const handleNewConsultation = useCallback(() => {
    setMessages([]);
    setInputText('');
    setAttachedImage(null);
    setUploadError(null);
    setLastPayload(null);
    setActiveTab('chat');
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 40);
  }, []);

  const handleQuickPrompt = useCallback(
    (prompt: string) => {
      setActiveTab('chat');
      void submitConsultation(prompt, null);
    },
    [submitConsultation],
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F6F7F4] text-[#1C2621]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewConsultation={handleNewConsultation}
      />

      <main className="flex-1">
        {activeTab === 'npk' && <NpkReferenceView onAskInChat={handleQuickPrompt} />}

        {activeTab === 'specimens' && (
          <SpecimenGalleryView onInspectSpecimen={handleAttachSpecimen} />
        )}

        {activeTab === 'chat' && (
          <div className="mx-auto flex max-w-[1380px] flex-col-reverse lg:flex-row gap-6 px-4 sm:px-6 py-6 items-start">
            <LeftContextRail
              onSelectPrompt={handleQuickPrompt}
              onSelectSpecimen={handleAttachSpecimen}
              disabled={isLoading}
            />

            <section
              aria-label="Plant infection and fertilizer diagnostic workspace"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const droppedFile = e.dataTransfer.files?.[0];
                void handleFileSelection(droppedFile);
              }}
              className="relative flex w-full min-w-0 flex-1 flex-col rounded-xl border border-[#DCE2D7] bg-white min-h-[calc(100vh-10rem)] lg:min-h-[calc(100vh-8.5rem)]"
            >
              {isDragging && (
                <div className="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#174E38] bg-[#F2F7F3]/95 p-6 text-center">
                  <Upload className="h-8 w-8 text-[#174E38]" aria-hidden="true" />
                  <p className="mt-2 font-display text-base font-semibold text-[#143D2B]">
                    Drop plant image to attach for infection scan
                  </p>
                  <p className="mt-1 text-xs text-[#55625A]">
                    Supports PNG, JPG, WebP, GIF, BMP, TIFF, SVG, HEIC, AVIF, and other image files
                  </p>
                </div>
              )}

              <div
                aria-live="polite"
                className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-5"
              >
                {messages.length === 0 ? (
                  <div className="mx-auto max-w-2xl py-6 sm:py-10">
                    <div className="text-xs font-medium text-[#55625A]">
                      Agricultural Diagnostics · Fertilizers &amp; Plant Pathology
                    </div>
                    <h1
                      style={{ textWrap: 'balance' }}
                      className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#143D2B]"
                    >
                      Plant Infection Detection &amp; Fertilizer Advisor
                    </h1>
                    <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#45534B]">
                      Upload any plant, leaf, stem, or crop image to screen for fungal, bacterial, viral, or pest infections—or ask for tailored NPK fertilizer schedules and deficiency remedies.
                    </p>

                    <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex flex-col items-start rounded-xl border border-[#DCE2D7] bg-[#FAFBF9] p-5 text-left transition-colors hover:border-[#174E38]/50 hover:bg-[#F3F6F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
                      >
                        <ImagePlus className="h-5 w-5 text-[#174E38]" aria-hidden="true" />
                        <span className="mt-3 font-display text-base font-semibold text-[#1C2621]">
                          Upload Plant Image
                        </span>
                        <span className="mt-1 text-xs leading-relaxed text-[#55625A]">
                          Accepts any image file format (PNG, JPG, WebP, GIF, BMP, TIFF, SVG, HEIC, AVIF, ICO).
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setInputText(
                            'What NPK fertilizer ratio and application schedule is best for ',
                          );
                          textareaRef.current?.focus();
                        }}
                        className="flex flex-col items-start rounded-xl border border-[#DCE2D7] bg-[#FAFBF9] p-5 text-left transition-colors hover:border-[#174E38]/50 hover:bg-[#F3F6F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
                      >
                        <Sprout className="h-5 w-5 text-[#174E38]" aria-hidden="true" />
                        <span className="mt-3 font-display text-base font-semibold text-[#1C2621]">
                          Ask About Fertilizers
                        </span>
                        <span className="mt-1 text-xs leading-relaxed text-[#55625A]">
                          Get crop-stage NPK ratios, organic amendments, foliar sprays, and dosage timing.
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {messages.map((msg, idx) => (
                      <DiagnosticMessageCard
                        key={msg.id}
                        message={msg}
                        onRetry={
                          idx === messages.length - 1 && msg.error ? handleRetryLast : undefined
                        }
                      />
                    ))}

                    {isLoading && (
                      <div className="rounded-xl border border-[#DCE2D7] bg-[#FAFBF9] p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#174E38]">
                          <Sprout className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Analyzing plant tissue and fertilizer requirements...</span>
                        </div>
                        <div className="mt-3 space-y-2">
                          <div className="h-3 w-3/4 rounded bg-[#E4EAE1] animate-pulse" />
                          <div className="h-3 w-1/2 rounded bg-[#E4EAE1] animate-pulse" />
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>

              <div className="border-t border-[#E5EAE1] bg-[#FAFBF9] px-4 sm:px-6 py-4 rounded-b-xl">
                {uploadError && (
                  <div
                    role="alert"
                    className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#991B1B]"
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{uploadError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadError(null)}
                      aria-label="Dismiss upload error"
                      className="rounded p-1 hover:bg-[#FEE2E2]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {attachedImage && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-[#DCE2D7] bg-white p-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-[#EDF0EA] flex items-center justify-center">
                        {attachedImage.previewable && attachedImage.previewUrl ? (
                          <img
                            src={attachedImage.previewUrl}
                            alt={`Preview of ${attachedImage.fileName}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FileImage className="h-5 w-5 text-[#174E38]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1C2621] truncate">
                          {attachedImage.fileName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#55625A]">
                          {formatMimeBadge(
                            attachedImage.originalMimeType,
                            attachedImage.fileName,
                          )}{' '}
                          ·{' '}
                          <span className="tabular-nums">
                            {formatFileSize(attachedImage.sizeBytes)}
                          </span>
                          {attachedImage.convertedToPng ? ' · Normalized for vision scan' : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      aria-label={`Remove ${attachedImage.fileName}`}
                      className="rounded-md p-1.5 text-[#55625A] transition-colors hover:bg-[#EDF0EA] hover:text-[#1C2621]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitConsultation();
                  }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.heic,.heif,.tif,.tiff,.bmp,.svg,.avif,.webp,.jfif,.ico,.raw,.dng,.cr2,.nef,.arw"
                    aria-label="Upload plant image file"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleFileSelection(file);
                      e.currentTarget.value = '';
                    }}
                  />

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Upload plant image"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#DCE2D7] bg-white px-3.5 text-xs font-semibold text-[#1C2621] transition-colors hover:border-[#174E38] hover:text-[#174E38] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>Upload Image</span>
                  </button>

                  <div className="flex-1 min-w-0">
                    <label htmlFor="agri-prompt-input" className="sr-only">
                      Ask about fertilizers or plant infections
                    </label>
                    <textarea
                      id="agri-prompt-input"
                      ref={textareaRef}
                      rows={1}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onPaste={(e) => {
                        const items = e.clipboardData?.items;
                        if (!items) return;
                        for (let i = 0; i < items.length; i += 1) {
                          if (items[i].type.startsWith('image/')) {
                            const pastedFile = items[i].getAsFile();
                            if (pastedFile) {
                              e.preventDefault();
                              void handleFileSelection(pastedFile);
                              break;
                            }
                          }
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void submitConsultation();
                        }
                      }}
                      placeholder="Ask about crop fertilizers, NPK ratios, or upload any plant image for infection detection..."
                      className="block w-full resize-none rounded-lg border border-[#DCE2D7] bg-white px-3.5 py-2.5 text-sm text-[#1C2621] placeholder:text-[#7A877F] focus:border-[#174E38] focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || (!inputText.trim() && !attachedImage)}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#174E38] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#123E2C] disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Send</span>
                  </button>
                </form>

                <p className="mt-2 text-[11px] text-[#66736B]">
                  Strictly scoped to agricultural fertilizers and plant infection detection · Any image format accepted (drag, paste, or upload)
                </p>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
