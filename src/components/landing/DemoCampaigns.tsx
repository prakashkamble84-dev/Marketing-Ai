import { CheckCircle2, Clock, Megaphone } from 'lucide-react';
import { DEMO_CAMPAIGNS } from '../../utils/interactiveDemoData';

export default function DemoCampaigns() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Megaphone className="size-4 text-[#8B6B2B]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#171717]">
            Sample campaign tracker
          </h3>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
          Sample campaign information · Illustrative only
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {DEMO_CAMPAIGNS.map((campaign) => {
          const isActive = campaign.status === 'Active';

          return (
            <article
              key={campaign.id}
              className="flex flex-col justify-between rounded-xl border border-[#E7E5E4] bg-white p-5"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display text-base font-semibold text-[#171717]">
                      {campaign.name}
                    </h4>
                    <p className="mt-1 text-xs text-[#525252]">
                      Channel: {campaign.channel}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                      isActive
                        ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                        : 'border-[#C7A15A]/40 bg-[#C7A15A]/10 text-[#8B6B2B]'
                    }`}
                  >
                    {isActive ? (
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{campaign.status}</span>
                  </span>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[#525252]">Sample completion</span>
                    <span className="font-mono tabular-nums text-[#171717]">
                      {campaign.progress}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${campaign.name} sample completion`}
                    aria-valuenow={campaign.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F1EFEA]"
                  >
                    <div
                      className={`h-full rounded-full ${
                        isActive ? 'bg-[#10B981]' : 'bg-[#C7A15A]'
                      } ${campaign.progressWidthClass}`}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-4 border-t border-[#E7E5E4] pt-3 text-xs text-[#525252]">
                {campaign.sampleNote}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
