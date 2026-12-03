import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  Info,
  ShieldAlert,
  Sprout,
} from 'lucide-react';
import type { DiagnosticReport } from '../utils/agriPolicy';
import { formatFileSize, formatMimeBadge } from '../utils/imageFile';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  text: string;
  image?: {
    fileName: string;
    mimeType: string;
    originalMimeType: string;
    sizeBytes: number;
    previewUrl: string | null;
    previewable: boolean;
    convertedToPng: boolean;
  };
  report?: DiagnosticReport;
  error?: string;
}

function SeverityIndicator({
  severity,
  label,
}: {
  severity: DiagnosticReport['severity'];
  label: string;
}) {
  if (severity === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (severity === 'moderate') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (severity === 'critical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (severity === 'out_of_scope') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174E38]">
      <Sprout className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function DiagnosticMessageCard({
  message,
  onRetry,
}: {
  message: ChatMessage;
  onRetry?: () => void;
}) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end min-w-0">
        <div className="w-full max-w-full sm:w-auto sm:max-w-xl min-w-0 rounded-xl border border-[#174E38]/20 bg-[#EDF3EE] px-4 py-3 text-sm text-[#1C2621]">
          {message.image && (
            <div className="mb-2.5 overflow-hidden rounded-lg border border-[#D4DFD6] bg-white max-w-full min-w-0">
              {message.image.previewable && message.image.previewUrl ? (
                <img
                  src={message.image.previewUrl}
                  alt={`Uploaded plant specimen: ${message.image.fileName}`}
                  referrerPolicy="no-referrer"
                  className="max-h-56 w-full object-cover"
                />
              ) : (
                <div className="flex items-center gap-3 px-3.5 py-3 bg-[#F6F8F5] text-[#2B3B33]">
                  <FileImage className="h-6 w-6 shrink-0 text-[#174E38]" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{message.image.fileName}</div>
                    <div className="text-[11px] text-[#55625A]">
                      Sent directly for multimodal analysis
                    </div>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-[#E6EBE2] px-3 py-1.5 text-[11px] text-[#55625A] min-w-0">
                <span className="font-mono font-medium text-[#1C2621] truncate max-w-[180px] sm:max-w-[260px]">
                  {message.image.fileName}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {formatMimeBadge(message.image.originalMimeType, message.image.fileName)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatFileSize(message.image.sizeBytes)}</span>
              </div>
            </div>
          )}

          {message.text && (
            <p className="leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>
          )}
        </div>
      </div>
    );
  }

  if (message.error) {
    return (
      <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#7F1D1D]">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Unable to complete agronomy analysis</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#991B1B]">{message.error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-lg border border-[#FCA5A5] bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEF2F2]"
          >
            Retry Request
          </button>
        )}
      </div>
    );
  }

  const report = message.report;
  if (!report) {
    return (
      <div className="rounded-xl border border-[#DCE2D7] bg-white p-5 text-sm leading-relaxed text-[#1C2621]">
        {message.text}
      </div>
    );
  }

  return (
    <article className="rounded-xl border border-[#DCE2D7] bg-white p-5 text-[#1C2621]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF0EA] pb-3">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1C2621]">
            {report.title}
          </h3>
          {(report.cropOrPlant || report.detectedCondition) && (
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#55625A]">
              {report.cropOrPlant && <span>{report.cropOrPlant}</span>}
              {report.cropOrPlant && report.detectedCondition && <span aria-hidden="true">·</span>}
              {report.detectedCondition && (
                <span className="font-medium text-[#1C2621]">{report.detectedCondition}</span>
              )}
            </div>
          )}
        </div>
        <SeverityIndicator severity={report.severity} label={report.severityLabel} />
      </div>

      <p className="mt-3.5 text-sm leading-relaxed text-[#25312B]">{report.summary}</p>

      {(report.npkRecommendation || report.dosageAndTiming) && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#EDF0EA] pt-4">
          {report.npkRecommendation && (
            <div>
              <div className="text-[11px] font-medium text-[#55625A]">
                Recommended Fertilizer / NPK
              </div>
              <div className="mt-1 font-mono text-sm font-medium text-[#143D2B] tabular-nums">
                {report.npkRecommendation}
              </div>
            </div>
          )}
          {report.dosageAndTiming && (
            <div>
              <div className="text-[11px] font-medium text-[#55625A]">
                Application Dosage &amp; Timing
              </div>
              <div className="mt-1 text-xs leading-relaxed text-[#1C2621]">
                {report.dosageAndTiming}
              </div>
            </div>
          )}
        </div>
      )}

      {report.treatmentSteps.length > 0 && (
        <div className="mt-4 border-t border-[#EDF0EA] pt-4">
          <h4 className="text-xs font-semibold text-[#1C2621]">
            Actionable Treatment &amp; Feeding Steps
          </h4>
          <ol className="mt-2 space-y-1.5 pl-4 text-xs leading-relaxed text-[#2B3B33] list-decimal">
            {report.treatmentSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {report.preventionTips.length > 0 && (
        <div className="mt-4 border-t border-[#EDF0EA] pt-4">
          <h4 className="text-xs font-semibold text-[#1C2621]">
            Prevention &amp; Soil Stewardship
          </h4>
          <ul className="mt-2 space-y-1.5 pl-4 text-xs leading-relaxed text-[#55625A] list-disc">
            {report.preventionTips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
