import { health } from '@/routes/api';

type BackendHealth = {
    status: 'ok';
};

export async function getBackendHealth(): Promise<BackendHealth> {
    const response = await fetch(health.url(), {
        headers: {
            Accept: 'application/json',
        },
    });

    if (!response.ok) {
        throw new Error(
            `Backend health request failed with status ${response.status}.`,
        );
    }

    const result: unknown = await response.json();

    if (!isBackendHealth(result)) {
        throw new Error(
            'Backend health endpoint returned an unexpected response.',
        );
    }

    return result;
}

function isBackendHealth(result: unknown): result is BackendHealth {
    return (
        typeof result === 'object' &&
        result !== null &&
        'status' in result &&
        result.status === 'ok'
    );
}
