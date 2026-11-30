import { Hash, Instagram, MessageSquareText, Sparkles } from 'lucide-react';
import { DEMO_AI_STUDIO_SAMPLE } from '../../utils/interactiveDemoData';

export default function DemoAiStudio() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Sample Creative Brief */}
      <div className="rounded-xl border border-[#E7E5E4] bg-white p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b border-[#E7E5E4] pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <MessageSquareText
              className="size-4 shrink-0 text-[#8B6B2B]"
              aria-hidden="true"
            />
            <h3 className="truncate text-sm font-semibold text-[#171717]">
              Sample creative brief
            </h3>
          </div>
          <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-[#525252]">
            Read-only sample
          </span>
        </div>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 border-b border-[#F1EFEA] pb-2.5">
            <dt className="text-xs font-medium text-[#525252]">Content type</dt>
            <dd className="font-medium text-[#171717]">
              {DEMO_AI_STUDIO_SAMPLE.contentType}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-[#F1EFEA] pb-2.5">
            <dt className="text-xs font-medium text-[#525252]">Platform</dt>
            <dd className="inline-flex items-center gap-1.5 font-medium text-[#171717]">
              <Instagram className="size-3.5 text-[#8B6B2B]" aria-hidden="true" />
              <span>{DEMO_AI_STUDIO_SAMPLE.platform}</span>
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-[#F1EFEA] pb-2.5">
            <dt className="text-xs font-medium text-[#525252]">Brand voice</dt>
            <dd className="font-medium text-[#171717]">
              {DEMO_AI_STUDIO_SAMPLE.brandVoice}
            </dd>
          </div>
        </dl>

        <div className="mt-4 rounded-xl border border-[#E7E5E4] bg-[#F8F7F4] p-3.5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525252]">
            Sample prompt
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#171717]">
            &ldquo;{DEMO_AI_STUDIO_SAMPLE.prompt}&rdquo;
          </p>
        </div>
      </div>

      {/* Right: Sample AI Output */}
      <div className="flex flex-col justify-between rounded-xl border border-[#E7E5E4] bg-white p-5 sm:p-6 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E5E4] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-[#8B6B2B]" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#8B6B2B]">
                {DEMO_AI_STUDIO_SAMPLE.sampleBadge}
              </span>
            </div>
            <span className="text-xs text-[#525252]">
              Instagram · Social Media Post
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                Generated headline
              </p>
              <h4 className="mt-1 font-display text-lg font-bold tracking-tight text-[#171717] sm:text-xl">
                {DEMO_AI_STUDIO_SAMPLE.headline}
              </h4>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                Sample caption
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#171717] sm:text-base">
                {DEMO_AI_STUDIO_SAMPLE.caption}
              </p>
            </div>

            <div>
              <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                <Hash className="size-3 text-[#8B6B2B]" aria-hidden="true" />
                <span>Suggested hashtags</span>
              </p>
              <p className="mt-1.5 font-mono text-xs leading-relaxed text-[#8B6B2B] sm:text-sm">
                {DEMO_AI_STUDIO_SAMPLE.hashtags.join('  ')}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-6 border-t border-[#E7E5E4] pt-3 text-xs text-[#525252]">
          Static illustrative output preview. Live workspaces use your saved Brand
          Kit to tailor messaging.
        </p>
      </div>
    </div>
  );
}
