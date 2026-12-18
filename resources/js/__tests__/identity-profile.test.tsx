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
            data: _data,
            method: _method,
            as: _as,
            ...props
        }: {
            href: string;
            children: React.ReactNode;
            onClick?: () => void;
            data?: unknown;
            method?: string;
            as?: string;
            [key: string]: unknown;
        }) => React.createElement('a', { href, ...props }, children),
        usePage: () => ({ url: inertiaState.url, props: inertiaState.props }),
        useForm: (initialData: Record<string, unknown>) => ({
            data: initialData,
            errors: {},
            processing: false,
            setData: vi.fn(),
            post: vi.fn(),
            patch: vi.fn(),
            reset: vi.fn(),
        }),
    };
});

beforeEach(() => {
    inertiaState.url = '/dashboard/start';
    inertiaState.props = {
        auth: {
            user: null,
            activeRole: null,
            clientProfile: null,
            providerProfile: null,
        },
    };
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

    it('renders client and provider profile forms without team or multi-business scope', () => {
        inertiaState.url = '/dashboard/profiles';

        const emptyProfilesMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(emptyProfilesMarkup).toContain('Create client profile');
        expect(emptyProfilesMarkup).toContain('id="client-profile-name"');
        expect(emptyProfilesMarkup).toContain('name="name"');
        expect(emptyProfilesMarkup).toContain(
            'Create a client profile to use this workspace.',
        );
        expect(emptyProfilesMarkup).toContain(
            'Create a provider profile to use this workspace.',
        );
        expect(emptyProfilesMarkup).toContain('Open provider business profile');
        expect(emptyProfilesMarkup).toContain(
            'One business profile per provider account. Team accounts are not supported.',
        );
        expect(emptyProfilesMarkup).not.toContain('Add another business');
        expect(emptyProfilesMarkup).not.toContain('Team member');

        inertiaState.props = {
            auth: {
                user: {
                    id: 1,
                    name: 'Avery Morgan',
                    email: 'avery@example.test',
                },
                activeRole: 'client',
                clientProfile: { id: 10, name: 'Harbor Client' },
                providerProfile: {
                    id: 20,
                    businessName: 'Avery Morgan Studio',
                },
            },
            status: 'client-profile-saved',
        };

        const populatedProfilesMarkup = renderToStaticMarkup(
            <IdentityPrototype />,
        );

        expect(populatedProfilesMarkup).toContain('value="Harbor Client"');
        expect(populatedProfilesMarkup).toContain('Avery Morgan Studio');
        expect(populatedProfilesMarkup).toContain('Save client profile');
        expect(populatedProfilesMarkup).toContain('Switch to provider');
        expect(populatedProfilesMarkup).toContain('aria-pressed="true"');
        expect(populatedProfilesMarkup).toContain(
            'href="/dashboard/active-role"',
        );
        expect(populatedProfilesMarkup).toContain('Client profile saved.');
        expect(populatedProfilesMarkup).toContain(
            'Manage provider business profile',
        );

        inertiaState.url = '/provider/dashboard/business-profile';
        const businessMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(businessMarkup).toContain('id="business-name"');
        expect(businessMarkup).toContain('name="business_name"');
        expect(businessMarkup).toContain('value="Avery Morgan Studio"');
        expect(businessMarkup).toContain('Save business profile');
        expect(businessMarkup).toContain(
            'One business profile per provider account. Team accounts are not supported.',
        );
        expect(businessMarkup).not.toContain('Add another business');
    });

    it('shows explicit create and success states for provider business profiles', () => {
        inertiaState.url = '/provider/dashboard/business-profile';
        inertiaState.props = {
            auth: {
                user: {
                    id: 1,
                    name: 'Avery Morgan',
                    email: 'avery@example.test',
                },
                activeRole: null,
                clientProfile: null,
                providerProfile: null,
            },
        };

        const createMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(createMarkup).toContain('Create business profile');
        expect(createMarkup).not.toContain('Save business profile');

        inertiaState.props = {
            auth: {
                user: {
                    id: 1,
                    name: 'Avery Morgan',
                    email: 'avery@example.test',
                },
                activeRole: 'provider',
                clientProfile: null,
                providerProfile: {
                    id: 20,
                    businessName: 'Avery Morgan Studio',
                },
            },
            status: 'provider-profile-saved',
        };

        const savedMarkup = renderToStaticMarkup(<IdentityPrototype />);

        expect(savedMarkup).toContain('Provider business profile saved.');
        expect(savedMarkup).toContain('Save business profile');
    });

    it('falls back to the start screen for unknown routes', () => {
        expect(getInitialIdentityScreen('/identity/unknown')).toBe('welcome');
        expect(getInitialIdentityScreen('/email/verification-result')).toBe(
            'welcome',
        );
    });
});
