import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import IdentityPrototype, {
    getInitialIdentityScreen,
} from '@/pages/prototype/identity';

const inertiaState = vi.hoisted(() => ({
    url: '/dashboard/start',
    props: {} as Record<string, unknown>,
}));

vi.mock('@inertiajs/react', async () => {
    const React = await import('react');

    return {
        Link: ({
            href,
            children,
            onClick: _onClick,
            ...props
        }: {
            href: string;
            children: React.ReactNode;
            onClick?: () => void;
            [key: string]: unknown;
        }) => React.createElement('a', { href, ...props }, children),
        usePage: () => ({ url: inertiaState.url, props: inertiaState.props }),
        useForm: (initialData: Record<string, unknown>) => ({
            data: initialData,
            errors: {},
            processing: false,
            setData: vi.fn(),
            post: vi.fn(),
            reset: vi.fn(),
        }),
    };
});

beforeEach(() => {
    inertiaState.url = '/dashboard/start';
    inertiaState.props = { auth: { user: null } };
});

describe('identity account screens', () => {
    it.each([
        ['/dashboard/start', 'welcome', 'Welcome, Avery Morgan'],
        ['/login', 'sign-in', 'Sign in'],
        ['/register', 'create-account', 'Create your account'],
        [
            '/email/verification-notice',
            'verification-notice',
            'Verify your email',
        ],
        ['/password/forgot', 'password-recovery', 'Reset your password'],
        [
            '/password/reset/sample-token',
            'reset-password',
            'Choose a new password',
        ],
        ['/dashboard/profiles', 'profiles', 'Choose a profile'],
        [
            '/provider/dashboard/business-profile',
            'business-profile',
            'Provider business profile',
        ],
    ])('renders the %s identity route', (path, screen, expectedText) => {
        inertiaState.url = path;

        const markup = renderToStaticMarkup(<IdentityPrototype />);

        expect(markup).toContain(expectedText);
        expect(getInitialIdentityScreen(path)).toBe(screen);
        if (['welcome', 'profiles', 'business-profile'].includes(screen)) {
            expect(markup).toContain('aria-label="Account dashboard"');
            expect(markup).toContain('aria-label="Workspace"');
            expect(markup).toContain('Open account menu');
        } else {
            expect(markup).toContain('aria-label="Account access screens"');
            expect(markup).toContain('Back to overview');
            expect(markup).not.toContain('aria-label="Workspace"');
        }
        if (['sign-in', 'create-account'].includes(screen)) {
            expect(markup).toContain('aria-label="Account introduction"');
            expect(markup).toContain('Clarity at every step.');
        } else {
            expect(markup).not.toContain('aria-label="Account introduction"');
        }
    });

    it('renders real sign-in and registration forms connected to server validation', () => {
        inertiaState.url = '/login';

        const signInMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(signInMarkup).toContain('id="sign-in-email"');
        expect(signInMarkup).toContain('name="email"');
        expect(signInMarkup).toContain('id="sign-in-password"');
        expect(signInMarkup).toContain('name="password"');
        expect(signInMarkup).toContain('Forgot password?');
        expect(signInMarkup).toContain('Create an account');
        expect(signInMarkup).not.toContain(
            'No credentials are checked or transmitted.',
        );

        inertiaState.url = '/register';
        const registrationMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(registrationMarkup).toContain('id="create-name"');
        expect(registrationMarkup).toContain('id="create-email"');
        expect(registrationMarkup).toContain('id="create-password"');
        expect(registrationMarkup).toContain(
            'id="create-password-confirmation"',
        );
        expect(registrationMarkup).toContain('name="password_confirmation"');
        expect(registrationMarkup).not.toContain('name="initial-profile"');
        expect(registrationMarkup).toContain(
            'One account uses one email address.',
        );
    });

    it('renders verification resend, recovery, and reset forms with explicit states', () => {
        inertiaState.url = '/email/verification-notice';
        inertiaState.props = {
            auth: {
                user: {
                    id: 1,
                    name: 'Jamie Rivera',
                    email: 'jamie@example.com',
                },
            },
        };
        const verificationMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(verificationMarkup).toContain('Resend verification email');
        expect(verificationMarkup).toContain('jamie@example.com');
        expect(verificationMarkup).toContain('Sign out');
        expect(verificationMarkup).not.toContain(
            'no verification email was sent',
        );

        inertiaState.url = '/password/forgot';
        inertiaState.props = { status: 'passwords.sent' };
        const recoveryMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(recoveryMarkup).toContain('id="recovery-email"');
        expect(recoveryMarkup).toContain('Send reset link');
        expect(recoveryMarkup).toContain(
            'If an account matches that email address, a password reset link is on its way.',
        );

        inertiaState.url = '/password/reset/sample-token';
        inertiaState.props = {
            token: 'sample-token',
            email: 'jamie@example.com',
        };
        const resetMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(resetMarkup).toContain('value="sample-token"');
        expect(resetMarkup).toContain('value="jamie@example.com"');
        expect(resetMarkup).toContain('id="reset-password"');
        expect(resetMarkup).toContain('id="reset-password-confirmation"');
        expect(resetMarkup).toContain('Reset password');
    });

    it('represents one account with client and provider profiles and one business', () => {
        inertiaState.url = '/dashboard/profiles';

        const profilesMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(profilesMarkup).toContain('Client profile');
        expect(profilesMarkup).toContain('Provider profile');
        expect(profilesMarkup).toContain('href="/provider/dashboard"');
        expect(profilesMarkup).toContain('aria-pressed="false"');

        inertiaState.url = '/provider/dashboard/business-profile';
        const businessMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(businessMarkup).toContain(
            'One business profile per provider account.',
        );
        expect(businessMarkup).toContain('Team accounts are not supported.');
        expect(businessMarkup).not.toContain('Add another business');
    });

    it('falls back to the start screen for unknown routes', () => {
        expect(getInitialIdentityScreen('/identity/unknown')).toBe('welcome');
        expect(getInitialIdentityScreen('/email/verification-result')).toBe(
            'welcome',
        );
    });
});
