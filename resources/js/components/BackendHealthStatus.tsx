import { useEffect, useState } from 'react';
import { getBackendHealth } from '@/lib/api-client';

type HealthStatus = 'checking' | 'connected' | 'unavailable';

const statusLabels: Record<HealthStatus, string> = {
    checking: 'Checking backend connection…',
    connected: 'Backend connected',
    unavailable: 'Backend unavailable — reload to retry',
};

const statusColors: Record<HealthStatus, string> = {
    checking: 'bg-status-warning',
    connected: 'bg-status-success',
    unavailable: 'bg-status-danger',
};

export function BackendHealthStatus() {
    const [status, setStatus] = useState<HealthStatus>('checking');

    useEffect(() => {
        let isMounted = true;

        void getBackendHealth().then(
            () => {
                if (isMounted) {
                    setStatus('connected');
                }
            },
            () => {
                if (isMounted) {
                    setStatus('unavailable');
                }
            },
        );

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-text-secondary"
        >
            <span
                aria-hidden="true"
                className={`size-2 rounded-full ${statusColors[status]}`}
            />
            {statusLabels[status]}
        </p>
    );
}
