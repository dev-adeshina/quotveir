import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBackendHealth } from '@/lib/api-client';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('backend API client', () => {
    it('requests the generated health route and returns its response', async () => {
        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify({ status: 'ok' }), {
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        await expect(getBackendHealth()).resolves.toEqual({ status: 'ok' });

        expect(fetchSpy).toHaveBeenCalledWith(
            expect.stringMatching(/\/api\/health$/),
            {
                headers: {
                    Accept: 'application/json',
                },
            },
        );
    });

    it('reports an unsuccessful backend response', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(null, { status: 503 }),
        );

        await expect(getBackendHealth()).rejects.toThrow(
            'Backend health request failed with status 503.',
        );
    });

    it('rejects an unexpected health response shape', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify({ version: '13' }), {
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        await expect(getBackendHealth()).rejects.toThrow(
            'Backend health endpoint returned an unexpected response.',
        );
    });
});
