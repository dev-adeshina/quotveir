import { Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';
import { store as switchActiveRole } from '@/actions/App/Http/Controllers/Account/ActiveRoleController';
import {
    store as storeClientProfile,
    update as updateClientProfile,
} from '@/actions/App/Http/Controllers/Account/ClientProfileController';
import {
    store as storeProviderProfile,
    update as updateProviderProfile,
} from '@/actions/App/Http/Controllers/Account/ProviderProfileController';
import {
    destroy as logoutSession,
    store as loginStore,
} from '@/actions/App/Http/Controllers/Auth/AuthenticatedSessionController';
import { store as resendVerification } from '@/actions/App/Http/Controllers/Auth/EmailVerificationNotificationController';
import { store as updatePassword } from '@/actions/App/Http/Controllers/Auth/NewPasswordController';
import { store as requestPasswordReset } from '@/actions/App/Http/Controllers/Auth/PasswordResetLinkController';
import { store as registerStore } from '@/actions/App/Http/Controllers/Auth/RegisteredUserController';
import { PageHeader } from '@/components/ui/PageHeader';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { mockUser } from '@/lib/mock/data';
import type { Auth } from '@/types/auth';

type IdentityScreen =
    | 'welcome'
    | 'sign-in'
    | 'create-account'
    | 'verification-notice'
    | 'password-recovery'
    | 'reset-password'
    | 'profiles'
    | 'business-profile';

type IdentityPageProps = {
    auth?: Partial<Auth>;
    status?: string | null;
    token?: string;
    email?: string;
};

const screens: {
    id: Exclude<IdentityScreen, 'reset-password'>;
    label: string;
}[] = [
    { id: 'welcome', label: 'Start' },
    { id: 'sign-in', label: 'Sign in' },
    { id: 'create-account', label: 'Create account' },
    { id: 'verification-notice', label: 'Verify email' },
    { id: 'password-recovery', label: 'Password recovery' },
    { id: 'profiles', label: 'Profiles' },
    { id: 'business-profile', label: 'Business profile' },
];

const screenPaths: Record<Exclude<IdentityScreen, 'reset-password'>, string> = {
    welcome: '/dashboard/start',
    'sign-in': '/login',
    'create-account': '/register',
    'verification-notice': '/email/verification-notice',
    'password-recovery': '/password/forgot',
    profiles: '/dashboard/profiles',
    'business-profile': '/provider/dashboard/business-profile',
};

export function getInitialIdentityScreen(url: string): IdentityScreen {
    const path = new URL(url, 'http://quotveir.test').pathname;

    if (path.startsWith('/password/reset/')) {
        return 'reset-password';
    }

    switch (path) {
        case screenPaths.welcome:
            return 'welcome';
        case screenPaths['sign-in']:
            return 'sign-in';
        case screenPaths['create-account']:
            return 'create-account';
        case screenPaths['verification-notice']:
            return 'verification-notice';
        case screenPaths['password-recovery']:
            return 'password-recovery';
        case screenPaths.profiles:
            return 'profiles';
        case screenPaths['business-profile']:
            return 'business-profile';
        default:
            return 'welcome';
    }
}

function IdentityField({
    id,
    label,
    type = 'text',
    autoComplete,
    name,
    value,
    onChange,
    error,
    required = true,
    minLength,
}: {
    id: string;
    label: string;
    type?: 'text' | 'email' | 'password';
    autoComplete?: string;
    name?: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    required?: boolean;
    minLength?: number;
}) {
    return (
        <div className="grid gap-1.5">
            <label
                htmlFor={id}
                className="text-sm font-medium text-text-primary"
            >
                {label}
            </label>
            <input
                id={id}
                name={name ?? id}
                type={type}
                autoComplete={autoComplete}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                required={required}
                minLength={minLength}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="w-full rounded-md border border-border-default bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted"
            />
            {error && (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="text-sm text-status-danger"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

function IdentityPanel({
    title,
    description,
    children,
    emphasized = false,
}: {
    title: string;
    description: string;
    children: ReactNode;
    emphasized?: boolean;
}) {
    return (
        <section
            aria-labelledby="identity-panel-title"
            className={`mx-auto w-full max-w-xl border border-border-default bg-surface p-5 ${
                emphasized
                    ? 'rounded-2xl shadow-xl shadow-black/5 sm:p-8'
                    : 'rounded-lg shadow-[0_1px_2px_rgba(23,35,45,0.04)] sm:p-7'
            }`}
        >
            <div className="mb-6 space-y-2">
                <h2
                    id="identity-panel-title"
                    className="text-lg font-semibold text-text-primary"
                >
                    {title}
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                    {description}
                </p>
            </div>
            {children}
        </section>
    );
}

function StatusMessage({
    tone = 'success',
    children,
}: {
    tone?: 'success' | 'warning';
    children: ReactNode;
}) {
    return (
        <p
            role="status"
            className={`rounded-md border p-3 text-sm leading-relaxed ${
                tone === 'warning'
                    ? 'border-status-warning/30 bg-status-warning-soft text-status-warning'
                    : 'border-status-success/30 bg-status-success-soft text-status-success'
            }`}
        >
            {children}
        </p>
    );
}

function PrimaryButton({
    children,
    type = 'button',
    disabled = false,
    onClick,
}: {
    children: ReactNode;
    type?: 'button' | 'submit';
    disabled?: boolean;
    onClick?: () => void;
}) {
    return (
        <button
            type={type}
            disabled={disabled}
            onClick={onClick}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
            {children}
        </button>
    );
}

export default function IdentityPrototype() {
    const { url, props } = usePage();
    const pageProps = props as IdentityPageProps;
    const screen = getInitialIdentityScreen(url);
    const auth = pageProps.auth;
    const activeRole = auth?.activeRole ?? null;
    const clientProfile = auth?.clientProfile ?? null;
    const providerProfile = auth?.providerProfile ?? null;

    const loginForm = useForm({
        email: '',
        password: '',
    });
    const registrationForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });
    const recoveryForm = useForm({
        email: '',
    });
    const resetForm = useForm({
        token: pageProps.token ?? '',
        email: pageProps.email ?? '',
        password: '',
        password_confirmation: '',
    });
    const resendForm = useForm({});
    const clientProfileForm = useForm({
        name: clientProfile?.name ?? '',
    });
    const providerProfileForm = useForm({
        business_name: providerProfile?.businessName ?? '',
    });

    const status = pageProps.status;
    const accountName = auth?.user?.name ?? mockUser.name;
    const accountEmail = auth?.user?.email;
    const profileStatusMessage =
        status === 'client-profile-saved'
            ? 'Client profile saved.'
            : status === 'provider-profile-saved'
              ? 'Provider business profile saved.'
              : null;
    const hasActiveProfile =
        activeRole === 'client'
            ? clientProfile !== null
            : activeRole === 'provider'
              ? providerProfile !== null
              : false;

    function submitSignIn(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        loginForm.post(loginStore.url(), {
            onFinish: () => loginForm.reset('password'),
        });
    }

    function submitRegistration(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        registrationForm.post(registerStore.url(), {
            onFinish: () =>
                registrationForm.reset('password', 'password_confirmation'),
        });
    }

    function submitRecovery(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        recoveryForm.post(requestPasswordReset.url());
    }

    function submitResetPassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        resetForm.post(updatePassword.url(), {
            onFinish: () =>
                resetForm.reset('password', 'password_confirmation'),
        });
    }

    function submitVerificationResend() {
        resendForm.post(resendVerification.url(), {
            preserveScroll: true,
        });
    }

    function submitClientProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (clientProfile) {
            clientProfileForm.patch(updateClientProfile.url(clientProfile.id));
        } else {
            clientProfileForm.post(storeClientProfile.url());
        }
    }

    function submitProviderProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (providerProfile) {
            providerProfileForm.patch(
                updateProviderProfile.url(providerProfile.id),
            );
        } else {
            providerProfileForm.post(storeProviderProfile.url());
        }
    }

    const currentScreen = screens.find(({ id }) => id === screen);
    const dashboardScreens: IdentityScreen[] = [
        'welcome',
        'profiles',
        'business-profile',
    ];
    const isDashboardScreen = dashboardScreens.includes(screen);
    const pageTitle =
        screen === 'welcome'
            ? 'Account overview'
            : screen === 'profiles'
              ? 'Profiles and role'
              : screen === 'business-profile'
                ? 'Provider business profile'
                : screen === 'verification-notice'
                  ? 'Verify your email'
                  : screen === 'password-recovery'
                    ? 'Reset your password'
                    : screen === 'reset-password'
                      ? 'Choose a new password'
                      : 'Account access';

    const content = (
        <div className="space-y-6">
            <PageHeader
                eyebrow={isDashboardScreen ? 'ACCOUNT' : 'ACCOUNT ACCESS'}
                title={pageTitle}
                description={
                    isDashboardScreen
                        ? 'Manage your account and profiles from the workspace dashboard.'
                        : screen === 'sign-in'
                          ? 'Sign in to an existing account.'
                          : screen === 'create-account'
                            ? 'Create your account and verify your email address.'
                            : screen === 'verification-notice'
                              ? 'Confirm the email address linked to your account.'
                              : screen === 'reset-password'
                                ? 'Enter a new password for your account.'
                                : 'Request a password reset link by email.'
                }
            />

            <nav
                aria-label={
                    isDashboardScreen
                        ? 'Account dashboard'
                        : 'Account access screens'
                }
                className="flex flex-wrap gap-2"
            >
                {screens
                    .filter(({ id }) =>
                        isDashboardScreen
                            ? dashboardScreens.includes(id)
                            : !dashboardScreens.includes(id),
                    )
                    .map(({ id, label }) => (
                        <Link
                            key={id}
                            href={screenPaths[id]}
                            aria-current={screen === id ? 'page' : undefined}
                            className={`rounded-pill border px-3 py-1.5 text-sm font-medium transition-colors ${
                                screen === id
                                    ? 'border-brand-cobalt-border bg-brand-cobalt-soft text-brand-cobalt-active'
                                    : 'border-border-default bg-surface text-text-secondary hover:bg-surface-hover'
                            }`}
                        >
                            {label}
                        </Link>
                    ))}
            </nav>

            {screen === 'welcome' && (
                <IdentityPanel
                    title={`Welcome, ${accountName}`}
                    description="Manage your client and provider profiles and switch workspaces without creating another account."
                >
                    {accountEmail && (
                        <p className="mb-4 text-sm text-text-secondary">
                            Signed in as {accountEmail}.
                        </p>
                    )}
                    {status === 'email-verified' && (
                        <div className="mb-4">
                            <StatusMessage>
                                Your email address has been verified.
                            </StatusMessage>
                        </div>
                    )}
                    {activeRole && (
                        <p className="mb-4 text-sm text-text-secondary">
                            Active workspace:{' '}
                            <span className="font-medium text-text-primary">
                                {activeRole === 'client'
                                    ? 'Client'
                                    : 'Provider'}
                            </span>
                        </p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                        {activeRole && hasActiveProfile ? (
                            <Link
                                href={`/${activeRole}/dashboard`}
                                className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                            >
                                Open {activeRole} workspace
                            </Link>
                        ) : (
                            <Link
                                href={screenPaths.profiles}
                                className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                            >
                                Set up profiles
                            </Link>
                        )}
                        <Link
                            href={screenPaths.profiles}
                            className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-default px-4 py-2.5 text-base font-medium text-text-primary hover:bg-surface-hover"
                        >
                            Profiles and role
                        </Link>
                    </div>
                </IdentityPanel>
            )}

            {screen === 'sign-in' && (
                <IdentityPanel
                    title="Sign in"
                    description="Enter the credentials for your existing account."
                    emphasized
                >
                    <form onSubmit={submitSignIn} className="grid gap-4">
                        {status && (
                            <StatusMessage>
                                {status === 'passwords.reset'
                                    ? 'Your password has been reset. Sign in with your new password.'
                                    : status}
                            </StatusMessage>
                        )}
                        <IdentityField
                            id="sign-in-email"
                            name="email"
                            label="Email address"
                            type="email"
                            autoComplete="email"
                            value={loginForm.data.email}
                            onChange={(value) =>
                                loginForm.setData('email', value)
                            }
                            error={loginForm.errors.email}
                        />
                        <IdentityField
                            id="sign-in-password"
                            name="password"
                            label="Password"
                            type="password"
                            autoComplete="current-password"
                            value={loginForm.data.password}
                            onChange={(value) =>
                                loginForm.setData('password', value)
                            }
                            error={loginForm.errors.password}
                        />
                        <PrimaryButton
                            type="submit"
                            disabled={loginForm.processing}
                        >
                            {loginForm.processing
                                ? 'Signing in…'
                                : 'Continue to dashboard'}
                        </PrimaryButton>
                        <div className="flex flex-wrap justify-between gap-3 text-sm">
                            <Link
                                href={screenPaths['password-recovery']}
                                className="font-medium text-brand-cobalt hover:underline"
                            >
                                Forgot password?
                            </Link>
                            <Link
                                href={screenPaths['create-account']}
                                className="font-medium text-brand-cobalt hover:underline"
                            >
                                Create an account
                            </Link>
                        </div>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'create-account' && (
                <IdentityPanel
                    title="Create your account"
                    description="One account uses one email address. After registration, we send a verification link to that address."
                    emphasized
                >
                    <form onSubmit={submitRegistration} className="grid gap-4">
                        <IdentityField
                            id="create-name"
                            name="name"
                            label="Your name"
                            autoComplete="name"
                            value={registrationForm.data.name}
                            onChange={(value) =>
                                registrationForm.setData('name', value)
                            }
                            error={registrationForm.errors.name}
                        />
                        <IdentityField
                            id="create-email"
                            name="email"
                            label="Email address"
                            type="email"
                            autoComplete="email"
                            value={registrationForm.data.email}
                            onChange={(value) =>
                                registrationForm.setData('email', value)
                            }
                            error={registrationForm.errors.email}
                        />
                        <IdentityField
                            id="create-password"
                            name="password"
                            label="Password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={registrationForm.data.password}
                            onChange={(value) =>
                                registrationForm.setData('password', value)
                            }
                            error={registrationForm.errors.password}
                        />
                        <IdentityField
                            id="create-password-confirmation"
                            name="password_confirmation"
                            label="Confirm password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={registrationForm.data.password_confirmation}
                            onChange={(value) =>
                                registrationForm.setData(
                                    'password_confirmation',
                                    value,
                                )
                            }
                            error={
                                registrationForm.errors.password_confirmation
                            }
                        />
                        <PrimaryButton
                            type="submit"
                            disabled={registrationForm.processing}
                        >
                            {registrationForm.processing
                                ? 'Creating account…'
                                : 'Create account'}
                        </PrimaryButton>
                        <Link
                            href={screenPaths['sign-in']}
                            className="justify-self-start text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Already have an account? Sign in
                        </Link>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'verification-notice' && (
                <IdentityPanel
                    title="Verify your email"
                    description="Open the verification link sent to the email address linked to your account. The link expires after 60 minutes."
                >
                    <div className="grid gap-4">
                        {status === 'verification-email-failed' ? (
                            <StatusMessage tone="warning">
                                We could not send the verification email. You
                                can request another link below.
                            </StatusMessage>
                        ) : (
                            <StatusMessage>
                                {status === 'verification-link-sent'
                                    ? 'A new verification link has been sent to your email address.'
                                    : 'We sent a verification link to your email address. Check your inbox and open the link to verify your account.'}
                            </StatusMessage>
                        )}
                        {accountEmail && (
                            <p className="text-sm text-text-secondary">
                                Verification emails are sent to{' '}
                                <span className="font-medium text-text-primary">
                                    {accountEmail}
                                </span>
                                .
                            </p>
                        )}
                        <div className="grid gap-3 sm:grid-cols-2">
                            <PrimaryButton
                                type="button"
                                disabled={resendForm.processing}
                                onClick={submitVerificationResend}
                            >
                                {resendForm.processing
                                    ? 'Sending…'
                                    : 'Resend verification email'}
                            </PrimaryButton>
                            <Link
                                href={logoutSession.url()}
                                method="post"
                                as="button"
                                className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-default px-4 py-2.5 text-base font-medium text-text-primary transition-colors hover:bg-surface-hover"
                            >
                                Sign out
                            </Link>
                        </div>
                    </div>
                </IdentityPanel>
            )}

            {screen === 'password-recovery' && (
                <IdentityPanel
                    title="Reset your password"
                    description="Enter your email address and we will send a password reset link if an account matches it."
                >
                    <form onSubmit={submitRecovery} className="grid gap-4">
                        {status && (
                            <StatusMessage>
                                {status === 'passwords.sent'
                                    ? 'If an account matches that email address, a password reset link is on its way.'
                                    : status}
                            </StatusMessage>
                        )}
                        <IdentityField
                            id="recovery-email"
                            name="email"
                            label="Email address"
                            type="email"
                            autoComplete="email"
                            value={recoveryForm.data.email}
                            onChange={(value) =>
                                recoveryForm.setData('email', value)
                            }
                            error={recoveryForm.errors.email}
                        />
                        <PrimaryButton
                            type="submit"
                            disabled={recoveryForm.processing}
                        >
                            {recoveryForm.processing
                                ? 'Sending…'
                                : 'Send reset link'}
                        </PrimaryButton>
                        <Link
                            href={screenPaths['sign-in']}
                            className="justify-self-start text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Return to sign in
                        </Link>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'reset-password' && (
                <IdentityPanel
                    title="Choose a new password"
                    description="Enter your email address and choose a new password. Each reset link can be used once and expires after 60 minutes."
                >
                    <form onSubmit={submitResetPassword} className="grid gap-4">
                        <input
                            type="hidden"
                            name="token"
                            value={resetForm.data.token}
                        />
                        <IdentityField
                            id="reset-email"
                            name="email"
                            label="Email address"
                            type="email"
                            autoComplete="email"
                            value={resetForm.data.email}
                            onChange={(value) =>
                                resetForm.setData('email', value)
                            }
                            error={resetForm.errors.email}
                        />
                        <IdentityField
                            id="reset-password"
                            name="password"
                            label="New password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={resetForm.data.password}
                            onChange={(value) =>
                                resetForm.setData('password', value)
                            }
                            error={resetForm.errors.password}
                        />
                        <IdentityField
                            id="reset-password-confirmation"
                            name="password_confirmation"
                            label="Confirm new password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={resetForm.data.password_confirmation}
                            onChange={(value) =>
                                resetForm.setData(
                                    'password_confirmation',
                                    value,
                                )
                            }
                            error={resetForm.errors.password_confirmation}
                        />
                        <PrimaryButton
                            type="submit"
                            disabled={resetForm.processing}
                        >
                            {resetForm.processing
                                ? 'Resetting password…'
                                : 'Reset password'}
                        </PrimaryButton>
                        <Link
                            href={screenPaths['password-recovery']}
                            className="justify-self-start text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Request a new reset link
                        </Link>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'profiles' && (
                <IdentityPanel
                    title="Choose a profile"
                    description="One account may have a client profile and a provider profile for one business. Switch roles without creating another account."
                >
                    {profileStatusMessage && (
                        <div className="mb-5">
                            <StatusMessage>
                                {profileStatusMessage}
                            </StatusMessage>
                        </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                        {(['client', 'provider'] as const).map((role) => {
                            const profileAvailable =
                                role === 'client'
                                    ? clientProfile !== null
                                    : providerProfile !== null;
                            const isActive = activeRole === role;

                            return (
                                <div
                                    key={role}
                                    className={`rounded-lg border p-4 ${
                                        isActive
                                            ? 'border-brand-cobalt-border bg-brand-cobalt-subtle'
                                            : 'border-border-default'
                                    }`}
                                >
                                    <span className="block text-base font-semibold text-text-primary">
                                        {role === 'client'
                                            ? 'Client profile'
                                            : 'Provider profile'}
                                    </span>
                                    <span className="mt-1 block text-sm text-text-secondary">
                                        {role === 'client'
                                            ? 'Review documents and follow connected projects.'
                                            : 'Manage one provider business and its service work.'}
                                    </span>
                                    {role === 'client' && clientProfile && (
                                        <span className="mt-2 block text-sm text-text-secondary">
                                            {clientProfile.name}
                                        </span>
                                    )}
                                    {role === 'provider' && providerProfile && (
                                        <span className="mt-2 block text-sm text-text-secondary">
                                            {providerProfile.businessName}
                                        </span>
                                    )}
                                    {profileAvailable ? (
                                        <Link
                                            href={switchActiveRole.url()}
                                            method="post"
                                            data={{ role }}
                                            as="button"
                                            aria-pressed={isActive}
                                            className={`mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
                                                isActive
                                                    ? 'bg-brand-cobalt text-white hover:bg-brand-cobalt-hover'
                                                    : 'border border-border-default text-text-primary hover:bg-surface-hover'
                                            }`}
                                        >
                                            {isActive
                                                ? `Active: ${role}`
                                                : `Switch to ${role}`}
                                        </Link>
                                    ) : (
                                        <p className="mt-4 text-sm text-text-muted">
                                            Create a {role} profile to use this
                                            workspace.
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-6 grid gap-6 border-t border-border-default pt-6">
                        <section aria-labelledby="client-profile-heading">
                            <h3
                                id="client-profile-heading"
                                className="text-base font-semibold text-text-primary"
                            >
                                {clientProfile
                                    ? 'Client profile'
                                    : 'Create client profile'}
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                                {clientProfile
                                    ? 'Update the name shown on your client profile.'
                                    : 'Add a client profile to review documents and follow connected projects.'}
                            </p>
                            <form
                                onSubmit={submitClientProfile}
                                className="mt-4 grid gap-4"
                            >
                                <IdentityField
                                    id="client-profile-name"
                                    name="name"
                                    label="Client profile name"
                                    autoComplete="name"
                                    value={clientProfileForm.data.name}
                                    onChange={(value) =>
                                        clientProfileForm.setData('name', value)
                                    }
                                    error={clientProfileForm.errors.name}
                                />
                                <div>
                                    <PrimaryButton
                                        type="submit"
                                        disabled={clientProfileForm.processing}
                                    >
                                        {clientProfileForm.processing
                                            ? 'Saving…'
                                            : clientProfile
                                              ? 'Save client profile'
                                              : 'Create client profile'}
                                    </PrimaryButton>
                                </div>
                            </form>
                        </section>

                        <section
                            aria-labelledby="provider-profile-heading"
                            className="border-t border-border-default pt-6"
                        >
                            <h3
                                id="provider-profile-heading"
                                className="text-base font-semibold text-text-primary"
                            >
                                {providerProfile
                                    ? 'Provider business profile'
                                    : 'Create provider business profile'}
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                                {providerProfile
                                    ? `Your provider account represents one business: ${providerProfile.businessName}.`
                                    : 'Add one business profile to respond to service requests and manage provider work.'}
                            </p>
                            <Link
                                href={screenPaths['business-profile']}
                                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md border border-border-default px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-surface-hover"
                            >
                                {providerProfile
                                    ? 'Manage provider business profile'
                                    : 'Open provider business profile'}
                            </Link>
                            <p className="mt-3 text-sm text-text-muted">
                                One business profile per provider account. Team
                                accounts are not supported.
                            </p>
                        </section>
                    </div>
                </IdentityPanel>
            )}

            {screen === 'business-profile' && (
                <IdentityPanel
                    title="Provider business profile"
                    description="A provider account represents one business. There are no team members or additional business profiles."
                >
                    {profileStatusMessage && (
                        <div className="mb-5">
                            <StatusMessage>
                                {profileStatusMessage}
                            </StatusMessage>
                        </div>
                    )}
                    <form
                        onSubmit={submitProviderProfile}
                        className="grid gap-4"
                    >
                        <IdentityField
                            id="business-name"
                            name="business_name"
                            label="Business name"
                            value={providerProfileForm.data.business_name}
                            onChange={(value) =>
                                providerProfileForm.setData(
                                    'business_name',
                                    value,
                                )
                            }
                            error={providerProfileForm.errors.business_name}
                        />
                        <div className="rounded-md border border-border-default bg-surface-subtle p-3 text-sm leading-relaxed text-text-secondary">
                            One business profile per provider account. Team
                            accounts are not supported.
                        </div>
                        <PrimaryButton
                            type="submit"
                            disabled={providerProfileForm.processing}
                        >
                            {providerProfileForm.processing
                                ? 'Saving…'
                                : providerProfile
                                  ? 'Save business profile'
                                  : 'Create business profile'}
                        </PrimaryButton>
                    </form>
                </IdentityPanel>
            )}

            <p className="text-center text-xs text-text-muted">
                {isDashboardScreen
                    ? `Account screen: ${currentScreen?.label ?? 'Account'}. Profiles are stored on this account and workspace access is checked by the server.`
                    : 'Account access uses server-side validation, secure sessions, and email verification.'}
            </p>
        </div>
    );

    return isDashboardScreen ? (
        <AppLayout title={pageTitle} description="Account and profile settings">
            {content}
        </AppLayout>
    ) : (
        <AuthLayout
            variant={
                screen === 'sign-in' || screen === 'create-account'
                    ? 'editorial'
                    : 'standard'
            }
        >
            {content}
        </AuthLayout>
    );
}
