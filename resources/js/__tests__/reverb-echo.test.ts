import type { ConnectionStatus } from 'laravel-echo';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createReverbEcho,
    disconnectEchoClient,
    getEchoClient,
    resolveReverbWebSocketConfig,
    subscribeToTestBroadcast,
    TEST_BROADCAST_EVENT,
    TEST_BROADCAST_MAXIMUM_MESSAGE_LENGTH,
    type ReverbEnvironment,
    type ReverbWebSocketConfig,
} from '@/lib/echo-client';

const { EchoMock, echoConstructor } = vi.hoisted(() => {
    const echoConstructor = vi.fn();

    class EchoMock {
        static instances: EchoMock[] = [];

        disconnect = vi.fn();

        constructor(options: unknown) {
            echoConstructor(options);
            EchoMock.instances.push(this);
        }
    }

    return { EchoMock, echoConstructor };
});
const pusherConstructor = vi.hoisted(() => vi.fn());

vi.mock('laravel-echo', () => ({
    default: EchoMock,
}));

vi.mock('pusher-js', () => ({
    default: pusherConstructor,
}));

type EchoClient = NonNullable<Parameters<typeof subscribeToTestBroadcast>[2]>;

function createRealtimeConfig(
    overrides: Partial<ReverbWebSocketConfig> = {},
): ReverbWebSocketConfig {
    return {
        key: 'reverb-key',
        wsHost: 'realtime.example.test',
        wsPort: 8080,
        wssPort: 8080,
        forceTLS: false,
        enabledTransports: ['ws', 'wss'],
        ...overrides,
    };
}

function createFakeEchoClient(initialStatus: ConnectionStatus = 'connected') {
    let onConnectionChange: ((status: ConnectionStatus) => void) | null = null;

    const listen = vi.fn();
    const stopListening = vi.fn();
    const subscribed = vi.fn();
    const error = vi.fn();
    const channel = {
        listen,
        stopListening,
        subscribed,
        error,
    };

    listen.mockReturnValue(channel);
    subscribed.mockReturnValue(channel);
    error.mockReturnValue(channel);

    const privateChannel = vi.fn(() => channel);
    const stopMonitoring = vi.fn();
    const onConnectionChangeSpy = vi.fn(
        (callback: (status: ConnectionStatus) => void) => {
            onConnectionChange = callback;

            return stopMonitoring;
        },
    );

    const client = {
        private: privateChannel,
        connectionStatus: vi.fn(() => initialStatus),
        connector: {
            onConnectionChange: onConnectionChangeSpy,
        },
        leave: vi.fn(),
        disconnect: vi.fn(),
    };

    return {
        channel,
        client: client as unknown as EchoClient,
        emitStatus: (status: ConnectionStatus): void => {
            onConnectionChange?.(status);
        },
        leave: client.leave,
        privateChannel,
        stopMonitoring,
    };
}

afterEach(() => {
    disconnectEchoClient();
    EchoMock.instances.length = 0;
    echoConstructor.mockReset();
    pusherConstructor.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

describe('Reverb Echo configuration', () => {
    it('resolves the Reverb websocket configuration from Vite environment values', () => {
        expect(
            resolveReverbWebSocketConfig({
                VITE_REVERB_APP_KEY: '  app-key  ',
                VITE_REVERB_HOST: '  localhost  ',
                VITE_REVERB_PORT: '8080',
                VITE_REVERB_SCHEME: 'HTTP',
            }),
        ).toEqual({
            key: 'app-key',
            wsHost: 'localhost',
            wsPort: 8080,
            wssPort: 8080,
            forceTLS: false,
            enabledTransports: ['ws', 'wss'],
        });
    });

    it('defaults the Reverb scheme and port from the selected transport', () => {
        expect(
            resolveReverbWebSocketConfig({
                VITE_REVERB_APP_KEY: 'app-key',
                VITE_REVERB_HOST: 'realtime.example.test',
            }),
        ).toMatchObject({
            wsPort: 443,
            wssPort: 443,
            forceTLS: true,
        });

        expect(
            resolveReverbWebSocketConfig({
                VITE_REVERB_APP_KEY: 'app-key',
                VITE_REVERB_HOST: 'realtime.example.test',
                VITE_REVERB_SCHEME: 'http',
            }),
        ).toMatchObject({
            wsPort: 80,
            wssPort: 80,
            forceTLS: false,
        });
    });

    it.each<[string, ReverbEnvironment]>([
        [
            'missing key',
            { VITE_REVERB_HOST: 'localhost', VITE_REVERB_PORT: '8080' },
        ],
        [
            'blank key',
            { VITE_REVERB_APP_KEY: '   ', VITE_REVERB_HOST: 'localhost' },
        ],
        [
            'missing host',
            { VITE_REVERB_APP_KEY: 'key', VITE_REVERB_PORT: '8080' },
        ],
        [
            'invalid scheme',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_SCHEME: 'ftp',
            },
        ],
        [
            'zero port',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_PORT: '0',
            },
        ],
        [
            'fractional port',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_PORT: '8080.5',
            },
        ],
        [
            'non-numeric port',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_PORT: 'abc',
            },
        ],
        [
            'hexadecimal port',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_PORT: '0x10',
            },
        ],
        [
            'exponent port',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_PORT: '1e3',
            },
        ],
        [
            'out-of-range port',
            {
                VITE_REVERB_APP_KEY: 'key',
                VITE_REVERB_HOST: 'localhost',
                VITE_REVERB_PORT: '65536',
            },
        ],
    ])('returns null for %s', (_label, environment) => {
        expect(resolveReverbWebSocketConfig(environment)).toBeNull();
    });

    it('creates Echo with the Reverb broadcaster and Pusher client', () => {
        const client = createReverbEcho(createRealtimeConfig());

        expect(client).toBe(EchoMock.instances[0]);
        expect(echoConstructor).toHaveBeenCalledWith({
            broadcaster: 'reverb',
            key: 'reverb-key',
            wsHost: 'realtime.example.test',
            wsPort: 8080,
            wssPort: 8080,
            forceTLS: false,
            enabledTransports: ['ws', 'wss'],
            Pusher: pusherConstructor,
        });
    });

    it('does not initialize Echo during server-side rendering', () => {
        vi.stubGlobal('window', undefined);
        vi.stubEnv('VITE_REVERB_APP_KEY', 'reverb-key');
        vi.stubEnv('VITE_REVERB_HOST', 'realtime.example.test');
        vi.stubEnv('VITE_REVERB_PORT', '8080');
        vi.stubEnv('VITE_REVERB_SCHEME', 'http');

        expect(getEchoClient()).toBeNull();
        expect(echoConstructor).not.toHaveBeenCalled();
    });

    it('lazily creates and reuses one browser Echo client', () => {
        vi.stubGlobal('window', {});
        vi.stubEnv('VITE_REVERB_APP_KEY', 'reverb-key');
        vi.stubEnv('VITE_REVERB_HOST', 'realtime.example.test');
        vi.stubEnv('VITE_REVERB_PORT', '8080');
        vi.stubEnv('VITE_REVERB_SCHEME', 'http');

        const firstClient = getEchoClient();
        const secondClient = getEchoClient();
        const echoInstance = EchoMock.instances[0];

        expect(firstClient).toBe(echoInstance);
        expect(secondClient).toBe(firstClient);
        expect(echoConstructor).toHaveBeenCalledTimes(1);
        expect(echoInstance).toBeDefined();

        disconnectEchoClient();

        expect(echoInstance?.disconnect).toHaveBeenCalledTimes(1);
        expect(getEchoClient()).not.toBe(echoInstance);
        expect(echoConstructor).toHaveBeenCalledTimes(2);
    });

    it('does not initialize Echo when Reverb environment values are incomplete', () => {
        vi.stubGlobal('window', {});
        vi.stubEnv('VITE_REVERB_APP_KEY', '');
        vi.stubEnv('VITE_REVERB_HOST', '');

        expect(getEchoClient()).toBeNull();
        expect(echoConstructor).not.toHaveBeenCalled();
    });
});

describe('authenticated test broadcast subscription', () => {
    it('subscribes to the private user channel and validates received payloads', () => {
        const { channel, client, leave, privateChannel, stopMonitoring } =
            createFakeEchoClient();
        const onMessage = vi.fn();
        const onSubscribed = vi.fn();
        const onError = vi.fn();

        const unsubscribe = subscribeToTestBroadcast(
            42,
            {
                onMessage,
                onSubscribed,
                onError,
            },
            client,
        );

        expect(privateChannel).toHaveBeenCalledWith('test.42');
        expect(channel.listen).toHaveBeenCalledWith(
            TEST_BROADCAST_EVENT,
            expect.any(Function),
        );

        const listener = channel.listen.mock.calls[0]?.[1] as (
            payload: unknown,
        ) => void;

        listener({ message: 'Hello from Reverb' });
        listener({
            message: 'x'.repeat(TEST_BROADCAST_MAXIMUM_MESSAGE_LENGTH),
        });

        expect(onMessage).toHaveBeenNthCalledWith(1, {
            message: 'Hello from Reverb',
        });
        expect(onMessage).toHaveBeenNthCalledWith(2, {
            message: 'x'.repeat(TEST_BROADCAST_MAXIMUM_MESSAGE_LENGTH),
        });

        listener({ message: '' });
        listener({
            message: 'x'.repeat(TEST_BROADCAST_MAXIMUM_MESSAGE_LENGTH + 1),
        });
        listener(null);
        listener({ message: 123 });

        expect(onMessage).toHaveBeenCalledTimes(2);
        expect(onError).toHaveBeenCalledTimes(4);

        const subscribedCallback = channel.subscribed.mock
            .calls[0]?.[0] as () => void;
        subscribedCallback();

        expect(onSubscribed).toHaveBeenCalledTimes(1);

        const errorCallback = channel.error.mock.calls[0]?.[0] as (
            error: unknown,
        ) => void;
        const authorizationError = { type: 'AuthError', status: 403 };

        errorCallback(authorizationError);

        expect(onError).toHaveBeenLastCalledWith(authorizationError);

        unsubscribe();

        expect(stopMonitoring).toHaveBeenCalledTimes(1);
        expect(channel.stopListening).toHaveBeenCalledWith(
            TEST_BROADCAST_EVENT,
            listener,
        );
        expect(leave).toHaveBeenCalledWith('test.42');
    });

    it('tracks connection failures and reconnects without duplicate notifications', () => {
        const { client, emitStatus } = createFakeEchoClient('connecting');
        const statuses: ConnectionStatus[] = [];
        const onReconnected = vi.fn();
        const onError = vi.fn();

        const unsubscribe = subscribeToTestBroadcast(
            9,
            {
                onMessage: vi.fn(),
                onConnectionStatusChange: (status) => statuses.push(status),
                onReconnected,
                onError,
            },
            client,
        );

        emitStatus('connecting');
        expect(statuses).toEqual([]);

        emitStatus('connected');
        expect(statuses).toEqual(['connected']);
        expect(onReconnected).not.toHaveBeenCalled();

        emitStatus('connected');
        expect(statuses).toEqual(['connected']);
        expect(onReconnected).not.toHaveBeenCalled();

        emitStatus('failed');
        expect(statuses).toEqual(['connected', 'failed']);
        expect(onError).toHaveBeenCalledTimes(1);
        expect(onError).toHaveBeenCalledWith(expect.any(Error));

        emitStatus('connected');
        expect(statuses).toEqual(['connected', 'failed', 'connected']);
        expect(onReconnected).toHaveBeenCalledTimes(1);

        emitStatus('disconnected');
        emitStatus('connected');
        expect(onReconnected).toHaveBeenCalledTimes(2);

        unsubscribe();
    });

    it('reports missing Reverb configuration without throwing', () => {
        const onError = vi.fn();
        const unsubscribe = subscribeToTestBroadcast(
            7,
            {
                onMessage: vi.fn(),
                onError,
            },
            null,
        );

        expect(onError).toHaveBeenCalledWith(expect.any(Error));

        expect(() => unsubscribe()).not.toThrow();
    });

    it.each([0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])(
        'rejects invalid user id %s before subscribing',
        (userId) => {
            const { client, privateChannel } = createFakeEchoClient();

            expect(() =>
                subscribeToTestBroadcast(
                    userId,
                    {
                        onMessage: vi.fn(),
                    },
                    client,
                ),
            ).toThrow(RangeError);
            expect(privateChannel).not.toHaveBeenCalled();
        },
    );
});
