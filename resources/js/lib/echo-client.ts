import Echo, { type ConnectionStatus, type EchoOptions } from 'laravel-echo';
import Pusher from 'pusher-js';

export type ReverbWebSocketConfig = {
    key: string;
    wsHost: string;
    wsPort: number;
    wssPort: number;
    forceTLS: boolean;
    enabledTransports: ['ws', 'wss'];
};

export type ReverbEnvironment = Partial<
    Record<
        | 'VITE_REVERB_APP_KEY'
        | 'VITE_REVERB_HOST'
        | 'VITE_REVERB_PORT'
        | 'VITE_REVERB_SCHEME',
        string | undefined
    >
>;

export type TestBroadcastPayload = {
    message: string;
};

export type TestBroadcastSubscriptionHandlers = {
    onMessage: (payload: TestBroadcastPayload) => void;
    onSubscribed?: () => void;
    onError?: (error: unknown) => void;
    onConnectionStatusChange?: (status: ConnectionStatus) => void;
    onReconnected?: () => void;
};

export const TEST_BROADCAST_CHANNEL_PREFIX = 'test.';
/** Echo listen syntax: the leading dot prevents namespace prefixing. */
export const TEST_BROADCAST_EVENT = '.test.broadcast';
export const TEST_BROADCAST_MAXIMUM_MESSAGE_LENGTH = 280;

const DEFAULT_PORTS = {
    http: 80,
    https: 443,
} as const;

let echoClient: Echo<'reverb'> | null = null;

export function resolveReverbWebSocketConfig(
    environment: ReverbEnvironment = import.meta.env,
): ReverbWebSocketConfig | null {
    const key = environment.VITE_REVERB_APP_KEY?.trim() ?? '';
    const host = environment.VITE_REVERB_HOST?.trim() ?? '';

    if (key === '' || host === '') {
        return null;
    }

    const scheme = (
        environment.VITE_REVERB_SCHEME?.trim() || 'https'
    ).toLowerCase();

    if (scheme !== 'http' && scheme !== 'https') {
        return null;
    }

    const configuredPort = environment.VITE_REVERB_PORT?.trim();
    const port = configuredPort
        ? Number(configuredPort)
        : DEFAULT_PORTS[scheme];

    if (
        (configuredPort && !/^[0-9]{1,5}$/.test(configuredPort)) ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        return null;
    }

    return {
        key,
        wsHost: host,
        wsPort: port,
        wssPort: port,
        forceTLS: scheme === 'https',
        enabledTransports: ['ws', 'wss'],
    };
}

export function buildReverbEchoOptions(
    config: ReverbWebSocketConfig,
): EchoOptions<'reverb'> {
    return {
        broadcaster: 'reverb',
        key: config.key,
        wsHost: config.wsHost,
        wsPort: config.wsPort,
        wssPort: config.wssPort,
        forceTLS: config.forceTLS,
        enabledTransports: config.enabledTransports,
        Pusher,
    };
}

export function createReverbEcho(
    config: ReverbWebSocketConfig,
    echoFactory: (options: EchoOptions<'reverb'>) => Echo<'reverb'> = (
        options,
    ) => new Echo(options),
): Echo<'reverb'> {
    return echoFactory(buildReverbEchoOptions(config));
}

export function getEchoClient(): Echo<'reverb'> | null {
    if (typeof window === 'undefined') {
        return null;
    }

    if (echoClient !== null) {
        return echoClient;
    }

    const config = resolveReverbWebSocketConfig();

    if (config === null) {
        return null;
    }

    echoClient = createReverbEcho(config);

    return echoClient;
}

export function disconnectEchoClient(): void {
    echoClient?.disconnect();
    echoClient = null;
}

export function subscribeToTestBroadcast(
    userId: number,
    handlers: TestBroadcastSubscriptionHandlers,
    client: Echo<'reverb'> | null = getEchoClient(),
): () => void {
    if (!Number.isSafeInteger(userId) || userId < 1) {
        throw new RangeError(
            'The test broadcast user ID must be a positive integer.',
        );
    }

    if (client === null) {
        handlers.onError?.(
            new Error('Reverb WebSocket configuration is missing or invalid.'),
        );

        return () => {};
    }

    const channelName = `${TEST_BROADCAST_CHANNEL_PREFIX}${userId}`;
    const channel = client.private(channelName);
    let previousStatus = client.connectionStatus();
    let hasConnected = previousStatus === 'connected';

    const handleMessage = (payload: unknown): void => {
        if (!isTestBroadcastPayload(payload)) {
            handlers.onError?.(
                new Error('Received an invalid test broadcast payload.'),
            );

            return;
        }

        handlers.onMessage(payload);
    };

    channel
        .listen(TEST_BROADCAST_EVENT, handleMessage)
        .subscribed(() => handlers.onSubscribed?.())
        .error((error: unknown) => handlers.onError?.(error));

    const stopMonitoring = client.connector.onConnectionChange((status) => {
        if (status === previousStatus) {
            return;
        }

        previousStatus = status;
        handlers.onConnectionStatusChange?.(status);

        if (status === 'failed') {
            handlers.onError?.(
                new Error('Reverb WebSocket connection failed.'),
            );
        }

        if (status === 'connected') {
            if (hasConnected) {
                handlers.onReconnected?.();
            }

            hasConnected = true;
        }
    });

    return () => {
        stopMonitoring();
        channel.stopListening(TEST_BROADCAST_EVENT, handleMessage);
        client.leave(channelName);
    };
}

function isTestBroadcastPayload(
    payload: unknown,
): payload is TestBroadcastPayload {
    if (
        typeof payload !== 'object' ||
        payload === null ||
        !('message' in payload) ||
        typeof payload.message !== 'string'
    ) {
        return false;
    }

    return (
        payload.message.length >= 1 &&
        payload.message.length <= TEST_BROADCAST_MAXIMUM_MESSAGE_LENGTH
    );
}
