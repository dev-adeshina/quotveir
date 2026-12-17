import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { store as loginStore } from '@/actions/App/Http/Controllers/Auth/AuthenticatedSessionController';
import { PageHeader } from '@/components/ui/PageHeader';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { mockUser, type Role } from '@/lib/mock/data';

type IdentityScreen =
    | 'welcome'
    | 'sign-in'
    | 'create-account'
    | 'verification-notice'
    | 'verification-result'
    | 'password-recovery'
    | 'recovery-result'
    | 'profiles'
    | 'business-profile';

type IdentityErrors = Partial<
    Record<'name' | 'email' | 'password' | 'businessName', string>
>;

const screens: { id: IdentityScreen; label: string }[] = [
    { id: 'welcome', label: 'Start' },
    { id: 'sign-in', label: 'Sign in' },
    { id: 'create-account', label: 'Create account' },
    { id: 'verification-notice', label: 'Verify email' },
    { id: 'password-recovery', label: 'Password recovery' },
    { id: 'profiles', label: 'Profiles' },
    { id: 'business-profile', label: 'Business profile' },
];

const screenPaths: Record<IdentityScreen, string> = {
    welcome: '/dashboard/start',
    'sign-in': '/login',
    'create-account': '/register',
    'verification-notice': '/email/verification-notice',
    'verification-result': '/email/verification-result',
    'password-recovery': '/password/forgot',
    'recovery-result': '/password/recovery-result',
    profiles: '/dashboard/profiles',
    'business-profile': '/provider/dashboard/business-profile',
};

export function getInitialIdentityScreen(url: string): IdentityScreen {
    const path = new URL(url, 'http://quotveir.test').pathname;

    switch (path) {
        case screenPaths.welcome:
            return 'welcome';
        case screenPaths['sign-in']:
            return 'sign-in';
        case screenPaths['create-account']:
            return 'create-account';
        case screenPaths['verification-notice']:
            return 'verification-notice';
        case screenPaths['verification-result']:
            return 'verification-result';
        case screenPaths['password-recovery']:
            return 'password-recovery';
        case screenPaths['recovery-result']:
            return 'recovery-result';
        case screenPaths.profiles:
            return 'profiles';
        case screenPaths['business-profile']:
            return 'business-profile';
        default:
            return 'welcome';
    }
}

export function validateIdentityEmail(email: string): string | undefined {
    if (!email.trim()) {
        return 'Enter your email address.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return 'Enter a valid email address.';
    }

    return undefined;
}

export function validateMockPassword(
    password: string,
    minimumLength = 1,
): string | undefined {
    if (!password) {
        return 'Enter a password.';
    }

    if (password.length < minimumLength) {
        return `Use at least ${minimumLength} characters.`;
    }

    return undefined;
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
    const { url } = usePage();
    const screen = getInitialIdentityScreen(url);
    const [errors, setErrors] = useState<IdentityErrors>({});
    const [selectedRole, setSelectedRole] = useState<Role>(mockUser.activeRole);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const loginForm = useForm({ email: '', password: '' });
    const [businessName, setBusinessName] = useState('Avery Morgan Studio');
    const [businessSaved, setBusinessSaved] = useState(false);

    function submitSignIn(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        loginForm.post(loginStore.url(), {
            onSuccess: () => loginForm.reset('password'),
        });
    }

    function submitRegistration(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const nextErrors: IdentityErrors = {
            name: name.trim() ? undefined : 'Enter your name.',
            email: validateIdentityEmail(email),
            password: validateMockPassword(password, 8),
        };
        setErrors(nextErrors);

        if (Object.values(nextErrors).some(Boolean)) {
            return;
        }

        router.visit(screenPaths['verification-notice']);
    }

    function submitRecovery(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const emailError = validateIdentityEmail(email);
        setErrors({ email: emailError });

        if (!emailError) {
            router.visit(screenPaths['recovery-result']);
        }
    }

    function submitBusinessProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const businessNameError = businessName.trim()
            ? undefined
            : 'Enter a business name.';
        setErrors({ businessName: businessNameError });

        if (!businessNameError) {
            setBusinessSaved(true);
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
                : 'Identity and profiles';

    const content = (
        <div className="space-y-6">
            <PageHeader
                eyebrow={
                    isDashboardScreen ? 'ACCOUNT' : 'ACCOUNT ACCESS · PROTOTYPE'
                }
                title={pageTitle}
                description={
                    isDashboardScreen
                        ? 'Manage your account and profiles from the workspace dashboard.'
                        : screen === 'sign-in'
                          ? 'Sign in to an existing account. Registration, verification, and password recovery remain prototypes.'
                          : 'Registration, verification, and recovery are shown as prototypes. Nothing is sent or saved.'
                }
            />

            <nav
                aria-label={
                    isDashboardScreen
                        ? 'Account dashboard'
                        : 'Identity prototype screens'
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
                    title={`Welcome, ${mockUser.name}`}
                    description="You are viewing the signed-in dashboard prototype. Choose a workspace or manage your profiles."
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Link
                            href="/client/dashboard"
                            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                        >
                            Open client workspace
                        </Link>
                        <Link
                            href="/provider/dashboard"
                            className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-default px-4 py-2.5 text-base font-medium text-text-primary hover:bg-surface-hover"
                        >
                            Open provider workspace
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
                        <Link
                            href={screenPaths['password-recovery']}
                            className="justify-self-start text-sm font-medium text-brand-cobalt hover:underline"
                        >
                            Forgot password?
                        </Link>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'create-account' && (
                <IdentityPanel
                    title="Create your account"
                    description="One account uses one email address. This mock form does not create an account."
                    emphasized
                >
                    <form onSubmit={submitRegistration} className="grid gap-4">
                        <IdentityField
                            id="create-name"
                            label="Your name"
                            autoComplete="name"
                            value={name}
                            onChange={setName}
                            error={errors.name}
                        />
                        <IdentityField
                            id="create-email"
                            label="Email address"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={setEmail}
                            error={errors.email}
                        />
                        <IdentityField
                            id="create-password"
                            label="Password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={password}
                            onChange={setPassword}
                            error={errors.password}
                        />
                        <PrimaryButton type="submit">
                            Continue to email verification
                        </PrimaryButton>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'verification-notice' && (
                <IdentityPanel
                    title="Verify your email"
                    description="In the real product, you would verify the address linked to your account."
                >
                    <div className="grid gap-4">
                        <p className="rounded-md border border-status-warning/30 bg-status-warning-soft p-3 text-sm leading-relaxed text-status-warning">
                            Prototype only: no account was created and no
                            verification email was sent.
                        </p>
                        <Link
                            href={screenPaths['verification-result']}
                            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                        >
                            View mock verification result
                        </Link>
                    </div>
                </IdentityPanel>
            )}

            {screen === 'verification-result' && (
                <IdentityPanel
                    title="Email verified (prototype)"
                    description="This is a mock success state only; no email address or account was verified."
                >
                    <Link
                        href={screenPaths.profiles}
                        className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                    >
                        Continue to profile dashboard
                    </Link>
                </IdentityPanel>
            )}

            {screen === 'password-recovery' && (
                <IdentityPanel
                    title="Reset your password"
                    description="Enter an email address to preview the recovery confirmation. The form does not send an email."
                >
                    <form onSubmit={submitRecovery} className="grid gap-4">
                        <IdentityField
                            id="recovery-email"
                            label="Email address"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={setEmail}
                            error={errors.email}
                        />
                        <PrimaryButton type="submit">Continue</PrimaryButton>
                    </form>
                </IdentityPanel>
            )}

            {screen === 'recovery-result' && (
                <IdentityPanel
                    title="Recovery preview"
                    description="This is a confirmation state for the prototype only."
                >
                    <p className="mb-4 rounded-md border border-status-warning/30 bg-status-warning-soft p-3 text-sm leading-relaxed text-status-warning">
                        No recovery email was sent and no password was changed.
                    </p>
                    <Link
                        href={screenPaths['sign-in']}
                        className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                    >
                        Return to sign in
                    </Link>
                </IdentityPanel>
            )}

            {screen === 'profiles' && (
                <IdentityPanel
                    title="Choose a profile"
                    description="One account may have a client profile and a provider profile for one business. Switch roles without creating another account."
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        {(['client', 'provider'] as const).map((role) => (
                            <button
                                key={role}
                                type="button"
                                onClick={() => setSelectedRole(role)}
                                aria-pressed={selectedRole === role}
                                className={`rounded-lg border p-4 text-left transition-colors ${
                                    selectedRole === role
                                        ? 'border-brand-cobalt-border bg-brand-cobalt-subtle'
                                        : 'border-border-default hover:bg-surface-hover'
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
                            </button>
                        ))}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link
                            href={`/${selectedRole}/dashboard`}
                            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-cobalt px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-brand-cobalt-hover"
                        >
                            Continue as {selectedRole}
                        </Link>
                    </div>
                </IdentityPanel>
            )}

            {screen === 'business-profile' && (
                <IdentityPanel
                    title="Provider business profile"
                    description="A provider account represents one business. There are no team members or additional business profiles in this prototype."
                >
                    <form
                        onSubmit={submitBusinessProfile}
                        className="grid gap-4"
                    >
                        <IdentityField
                            id="business-name"
                            label="Business name"
                            value={businessName}
                            onChange={(value) => {
                                setBusinessName(value);
                                setBusinessSaved(false);
                            }}
                            error={errors.businessName}
                        />
                        <div className="rounded-md border border-border-default bg-surface-subtle p-3 text-sm leading-relaxed text-text-secondary">
                            One business profile per provider account. Team
                            accounts are not supported.
                        </div>
                        <PrimaryButton type="submit">
                            Save mock profile
                        </PrimaryButton>
                        {businessSaved && (
                            <p
                                role="status"
                                className="text-sm font-medium text-status-success"
                            >
                                Mock profile updated in this screen only;
                                nothing was persisted.
                            </p>
                        )}
                    </form>
                </IdentityPanel>
            )}

            <p className="text-center text-xs text-text-muted">
                {currentScreen
                    ? `Prototype screen: ${currentScreen.label}`
                    : 'Prototype screen'}
                . No authentication, persistence, or email services are
                connected.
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
