import { Badge, statusTone, type BadgeTone } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export interface TimelineItem {
    id: string;
    title: string;
    date: string;
    status: string;
    detail?: string;
}

const markerToneClasses: Record<BadgeTone, string> = {
    neutral: 'border-border-strong bg-surface',
    brand: 'border-brand-cobalt bg-brand-cobalt-soft',
    accent: 'border-accent-cognac bg-accent-cognac-soft',
    success: 'border-status-success bg-status-success-soft',
    warning: 'border-status-warning bg-status-warning-soft',
    danger: 'border-status-danger bg-status-danger-soft',
};

export function Timeline({
    items,
    label = 'Timeline',
    emptyMessage = 'Nothing to show on the timeline yet.',
}: {
    items: TimelineItem[];
    label?: string;
    emptyMessage?: string;
}) {
    if (items.length === 0) {
        return (
            <div className="rounded-md border border-dashed border-border-strong bg-surface-hover px-5 py-10 text-center text-sm text-text-muted">
                {emptyMessage}
            </div>
        );
    }

    return (
        <div className="relative">
            <div
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-[7px] w-px bg-border-strong"
            />
            <ol aria-label={label} className="space-y-7">
                {items.map((item) => {
                    const tone = statusTone(item.status);

                    return (
                        <li key={item.id} className="relative pl-8">
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'absolute top-2 left-0 size-4 rounded-full border-2',
                                    markerToneClasses[tone],
                                )}
                            />
                            <div className="rounded-lg border border-border-default bg-surface p-4">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                        <p className="text-xs font-medium text-text-muted tabular-nums">
                                            {item.date}
                                        </p>
                                        <p className="mt-1 text-base font-semibold text-text-primary">
                                            {item.title}
                                        </p>
                                        {item.detail && (
                                            <p className="mt-1 text-sm text-text-secondary">
                                                {item.detail}
                                            </p>
                                        )}
                                    </div>
                                    <Badge tone={tone}>{item.status}</Badge>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
