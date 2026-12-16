import React from 'react';
import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import type { BrandCollaboration } from '../data/muskaanData';
import { sanitizeExternalUrl } from '../utils/storeLogic';

interface CollaborationsSectionProps {
  collaborations: readonly BrandCollaboration[];
  creatorMode: boolean;
  onOpenCreatorEditor: () => void;
  onDeleteCollaboration: (id: string) => void;
}

export function CollaborationsSection({
  collaborations,
  creatorMode,
  onOpenCreatorEditor,
  onDeleteCollaboration,
}: CollaborationsSectionProps) {
  return (
    <section
      id="collaborations"
      className="scroll-mt-20 py-12 sm:py-16 bg-white border-b border-[#F3D5DC]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1A1C]">
              Verified Brand Collaborations
            </h2>
            <p className="mt-1.5 text-sm text-[#66575D] max-w-xl">
              Recent beauty, skincare, and fashion campaigns crafted for high audience
              trust and authentic product discovery.
            </p>
          </div>

          {creatorMode && (
            <button
              type="button"
              onClick={onOpenCreatorEditor}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FFF5F7] border border-[#D83A56] text-xs font-semibold text-[#D83A56] hover:bg-[#FCE7EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Collaboration</span>
            </button>
          )}
        </div>

        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-5">
          {collaborations.map((collab) => (
            <article
              key={collab.id}
              data-testid={`collab-card-${collab.id}`}
              className="p-5 sm:p-6 rounded-2xl bg-[#FFF5F7]/75 border border-[#F3D5DC] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#D83A56]">
                      {collab.deliverable}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#1F1A1C]">
                      {collab.brandName}
                    </h3>
                  </div>

                  {creatorMode && (
                    <button
                      type="button"
                      onClick={() => onDeleteCollaboration(collab.id)}
                      aria-label={`Remove ${collab.brandName} collaboration`}
                      className="min-w-[36px] min-h-[36px] rounded-lg bg-white border border-[#F3D5DC] text-[#B42843] hover:bg-[#D83A56] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-sm text-[#5E4E54] leading-relaxed">
                  {collab.highlight}
                </p>
              </div>

              <div className="pt-3 border-t border-[#F3D5DC]/80 flex items-center justify-between">
                <span className="text-xs font-medium text-[#66575D]">
                  Verified Campaign
                </span>
                <a
                  href={sanitizeExternalUrl(collab.linkUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D83A56] hover:text-[#BF2D48] transition-colors py-1"
                >
                  <span>View on Instagram</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
