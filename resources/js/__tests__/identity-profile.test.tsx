import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import IdentityPrototype, {
    getInitialIdentityScreen,
    validateIdentityEmail,
    validateMockPassword,
} from '@/pages/prototype/identity';

const inertiaState = vi.hoisted(() => ({ url: '/dashboard/start' }));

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
        usePage: () => ({ url: inertiaState.url }),
        router: { visit: vi.fn() },
    };
});

describe('identity prototype screens', () => {
    it.each([
        ['/dashboard/start', 'welcome', 'Welcome, Avery Morgan'],
        ['/login', 'sign-in', 'Sign in'],
        ['/register', 'create-account', 'Create your account'],
        [
            '/email/verification-notice',
            'verification-notice',
            'Verify your email',
        ],
        [
            '/email/verification-result',
            'verification-result',
            'Email verified (prototype)',
        ],
        ['/password/forgot', 'password-recovery', 'Reset your password'],
        ['/password/recovery-result', 'recovery-result', 'Recovery preview'],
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
            expect(markup).toContain('aria-label="Identity prototype screens"');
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

    it('provides local sign-in and account creation forms without sending credentials', () => {
        inertiaState.url = '/login';

        const signInMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(signInMarkup).toContain('name="sign-in-email"');
        expect(signInMarkup).toContain('name="sign-in-password"');
        expect(signInMarkup).toContain(
            'No credentials are checked or transmitted.',
        );
        expect(signInMarkup).toContain('Continue to dashboard');
        expect(signInMarkup).not.toContain('Profiles</a>');

        inertiaState.url = '/register';
        const registrationMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(registrationMarkup).toContain('name="create-name"');
        expect(registrationMarkup).toContain('name="create-email"');
        expect(registrationMarkup).toContain('name="create-password"');
        expect(registrationMarkup).not.toContain('name="initial-profile"');
        expect(registrationMarkup).toContain('does not create an account');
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

    it('does not imply that verification or recovery sends email', () => {
        inertiaState.url = '/email/verification-notice';
        const verificationMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(verificationMarkup).toContain('no verification email was sent');

        inertiaState.url = '/password/recovery-result';
        const recoveryMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(recoveryMarkup).toContain('No recovery email was sent');
        expect(recoveryMarkup).toContain('no password was changed');
    });
});

describe('identity mock validation', () => {
    it('accepts a well-formed email and rejects missing or malformed values', () => {
        expect(validateIdentityEmail('avery@example.test')).toBeUndefined();
        expect(validateIdentityEmail('  avery@example.test  ')).toBeUndefined();
        expect(validateIdentityEmail('')).toBe('Enter your email address.');
        expect(validateIdentityEmail('not-an-email')).toBe(
            'Enter a valid email address.',
        );
    });

    it('requires a password and enforces the mock registration minimum length', () => {
        expect(validateMockPassword('')).toBe('Enter a password.');
        expect(validateMockPassword('short', 8)).toBe(
            'Use at least 8 characters.',
        );
        expect(validateMockPassword('mock-password', 8)).toBeUndefined();
    });

    it('falls back to the start screen for unknown routes', () => {
        expect(getInitialIdentityScreen('/identity/unknown')).toBe('welcome');
    });
});
