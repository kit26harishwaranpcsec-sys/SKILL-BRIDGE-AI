import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, BadgeCheck, CheckCircle2, Download, Eye, Lock } from 'lucide-react';
import type { CareerId } from '../types';
import type { CertificateRecord, RoadmapStage, StageProgress } from '../types/roadmap';
import {
  downloadCertificatePng,
  renderCertificateCanvas,
  type CertificateTheme,
} from '../utils/certificateCanvas';
import { generateCertificateCode, getLocalIsoDate } from '../utils/storage';

interface CertificateSectionProps {
  careerId: CareerId;
  careerTitle: string;
  learnerName: string;
  stages: RoadmapStage[];
  stageProgressMap: Record<string, StageProgress>;
  checklistDone: Record<string, number>;
  existingCertificate?: CertificateRecord;
  passportCerts: string[];
  onClaimCertificate: (cert: CertificateRecord) => void;
  onSaveCertToPassport: (certTitle: string) => void;
  onOpenStage: (stageId: string) => void;
}

export const CertificateSection: React.FC<CertificateSectionProps> = ({
  careerId,
  careerTitle,
  learnerName,
  stages,
  stageProgressMap,
  checklistDone,
  existingCertificate,
  passportCerts,
  onClaimCertificate,
  onSaveCertToPassport,
  onOpenStage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [certTheme, setCertTheme] = useState<CertificateTheme>('dark');
  const [customName, setCustomName] = useState(
    existingCertificate?.learnerName || learnerName || 'SkillBridge Learner',
  );
  const [showSamplePreview, setShowSamplePreview] = useState(false);

  useEffect(() => {
    if (!existingCertificate && learnerName) {
      setCustomName(learnerName);
    }
  }, [existingCertificate, learnerName]);

  const { completedStages, remainingStages, avgQuizScore } = useMemo(() => {
    let completed = 0;
    const remaining: RoadmapStage[] = [];
    const quizScores: number[] = [];

    stages.forEach((stage) => {
      const p = stageProgressMap[stage.id];
      const done =
        Boolean(checklistDone[stage.id]) || (Boolean(p?.problemPassed) && Boolean(p?.quizPassed));
      if (done) {
        completed += 1;
      } else {
        remaining.push(stage);
      }
      if (p && p.bestQuizScore > 0) {
        quizScores.push(p.bestQuizScore);
      }
    });

    const avg = quizScores.length
      ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
      : 0;

    return { completedStages: completed, remainingStages: remaining, avgQuizScore: avg };
  }, [checklistDone, stageProgressMap, stages]);

  const eligible = stages.length > 0 && completedStages >= stages.length;

  const activeCert: CertificateRecord = useMemo(() => {
    if (existingCertificate) {
      return {
        ...existingCertificate,
        learnerName: customName.trim() || existingCertificate.learnerName,
      };
    }
    return {
      id: careerId,
      certificateCode: 'SB-PREVIEW-000',
      careerId,
      careerTitle,
      learnerName: customName.trim() || learnerName || 'SkillBridge Learner',
      issuedAt: getLocalIsoDate(),
      completedStages,
      totalStages: stages.length,
      averageQuizScore: eligible ? Math.max(avgQuizScore, 80) : avgQuizScore,
    };
  }, [
    avgQuizScore,
    careerId,
    careerTitle,
    completedStages,
    customName,
    eligible,
    existingCertificate,
    learnerName,
    stages.length,
  ]);

  const shouldRenderCanvas = Boolean(existingCertificate) || eligible || showSamplePreview;

  useEffect(() => {
    if (!shouldRenderCanvas || !canvasRef.current) return;
    renderCertificateCanvas(canvasRef.current, activeCert, certTheme);
  }, [activeCert, certTheme, shouldRenderCanvas]);

  const passportCertTitle = existingCertificate
    ? `SkillBridge AI: ${existingCertificate.careerTitle} Track (${existingCertificate.certificateCode})`
    : '';
  const alreadyInPassport =
    Boolean(passportCertTitle) &&
    passportCerts.some((c) => c.includes(existingCertificate?.certificateCode || '___'));

  const handleClaim = () => {
    const cleanName = customName.trim() || learnerName || 'SkillBridge Learner';
    const record: CertificateRecord = {
      id: careerId,
      certificateCode: generateCertificateCode(careerId, cleanName),
      careerId,
      careerTitle,
      learnerName: cleanName,
      issuedAt: getLocalIsoDate(),
      completedStages,
      totalStages: stages.length,
      averageQuizScore: avgQuizScore || 100,
    };
    onClaimCertificate(record);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {careerTitle} Completion Certificate
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Complete all {stages.length} roadmap stages to claim your high-resolution downloadable credential.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold shrink-0">
            {existingCertificate ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <Award className="h-4 w-4" />
                Issued
              </span>
            ) : eligible ? (
              <span className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
                <CheckCircle2 className="h-4 w-4" />
                Ready to claim
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                <Lock className="h-4 w-4" />
                {completedStages}/{stages.length} stages
              </span>
            )}
          </div>
        </div>

        {/* Customization & Actions Bar */}
        <div className="mt-5 flex flex-col gap-4 border-t border-slate-200 pt-5 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label
                htmlFor="cert-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Name on certificate
              </label>
              <input
                id="cert-name"
                type="text"
                maxLength={60}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-64 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090D16] self-start">
              {(['dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCertTheme(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    certTheme === mode
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {mode === 'dark' ? 'Obsidian Edition' : 'Print Ivory'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!eligible && !existingCertificate && (
              <button
                type="button"
                onClick={() => setShowSamplePreview((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Eye className="h-4 w-4" />
                <span>{showSamplePreview ? 'Hide Preview' : 'Preview Sample'}</span>
              </button>
            )}

            {eligible && !existingCertificate && (
              <button
                type="button"
                onClick={handleClaim}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 whitespace-nowrap"
              >
                <Award className="h-4 w-4" />
                <span>Claim Certificate</span>
              </button>
            )}

            {existingCertificate && (
              <>
                <button
                  type="button"
                  onClick={() => downloadCertificatePng(activeCert, certTheme)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  disabled={alreadyInPassport}
                  onClick={() => onSaveCertToPassport(passportCertTitle)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <BadgeCheck className="h-4 w-4 text-emerald-500" />
                  <span>{alreadyInPassport ? 'Saved in Passport' : 'Save to Skill Passport'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {shouldRenderCanvas ? (
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#101726] sm:p-6">
          {!existingCertificate && !eligible && (
            <p className="mb-3 text-xs font-medium text-amber-700 dark:text-amber-400">
              Sample preview — complete the remaining {remainingStages.length} stage
              {remainingStages.length === 1 ? '' : 's'} to unlock your official credential code and PNG download.
            </p>
          )}
          <div className="overflow-hidden rounded-lg border border-slate-200 shadow-sm dark:border-slate-800">
            <canvas
              ref={canvasRef}
              className="block h-auto w-full"
              aria-label={`${careerTitle} completion certificate preview`}
            />
          </div>
        </section>
      ) : null}

      {remainingStages.length > 0 && !existingCertificate && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Remaining stages to unlock certificate ({remainingStages.length})
          </h3>
          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {remainingStages.map((stage) => (
              <div
                key={stage.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{stage.skill}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stage.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenStage(stage.id)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-500"
                >
                  Practice Stage
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
