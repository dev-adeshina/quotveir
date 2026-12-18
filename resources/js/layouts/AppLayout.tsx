import { Link, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { store as switchActiveRole } from '@/actions/App/Http/Controllers/Account/ActiveRoleController';
import { destroy as destroySession } from '@/actions/App/Http/Controllers/Auth/AuthenticatedSessionController';
import { Badge } from '@/components/ui/Badge';
import {
    clientNavigation,
    mockUser,
    providerNavigation,
    type NavigationItem,
    type Role,
} from '@/lib/mock/data';
import { cn } from '@/lib/utils';
import type { Auth } from '@/types/auth';

const navigationByRole: Record<Role, NavigationItem[]> = {
    client: clientNavigation,
    provider: providerNavigation,
};

const roleLabels: Record<Role, string> = {
    client: 'Client',
    provider: 'Provider',
};

function isRole(value: string | null | undefined): value is Role {
    return value === 'client' || value === 'provider';
}

function WorkspaceRoleLink({
    option,
    role,
    signedIn,
    available,
    className,
    children,
}: {
    option: Role;
    role: Role;
    signedIn: boolean;
    available: boolean;
    className: string;
    children: ReactNode;
}) {
    const isActive = role === option;

    if (signedIn) {
        if (available) {
            return (
                <Link
                    href={switchActiveRole.url()}
                    method="post"
                    data={{ role: option }}
                    aria-current={isActive ? 'page' : undefined}
                    className={className}
                >
                    {children}
                </Link>
            );
        }

        return (
            <Link
                href="/dashboard/profiles"
                title={`Create a ${roleLabels[option].toLowerCase()} profile to open this workspace`}
                className={className}
            >
                {children}
            </Link>
        );
    }

    return (
        <Link
            href={`/${option}/dashboard`}
            aria-current={isActive ? 'page' : undefined}
            className={className}
        >
            {children}
        </Link>
    );
}

function NavigationLinks({
    items,
    currentUrl,
    onNavigate,
}: {
    items: NavigationItem[];
    currentUrl: string;
    onNavigate?: () => void;
}) {
    const currentPath = new URL(currentUrl, 'http://quotveir.test').pathname;

    return (
        <nav aria-label="Workspace" className="flex flex-col gap-1">
            {items.map((item) => {
                const isActive =
                    currentPath === item.href ||
                    currentPath.startsWith(`${item.href}/`);

                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                            'rounded-md px-3 py-2.5 text-base font-medium transition-colors',
                            isActive
                                ? 'bg-brand-cobalt-soft text-brand-cobalt-active'
                                : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary',
                        )}
                    >
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}

function Sidebar({ role, currentUrl }: { role: Role; currentUrl: string }) {
    return (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 shrink-0 flex-col border-r border-border-default bg-surface px-4 py-6 md:flex">
            <Link href="/" className="mb-8 flex items-center gap-3 px-2">
                <span className="flex size-9 items-center justify-center rounded-lg bg-brand-cobalt text-sm font-bold text-white">
                    QV
                </span>
                <span className="text-base font-semibold tracking-tight text-text-primary">
                    QuotVeir
                </span>
            </Link>

            <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                {roleLabels[role]} workspace
            </p>
            <NavigationLinks
                items={navigationByRole[role]}
                currentUrl={currentUrl}
            />

            <div className="mt-auto rounded-lg border border-border-default bg-surface-subtle p-4">
                <p className="text-xs font-semibold text-text-primary">
                    Prototype mode
                </p>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    Screens use isolated mock data. Reloading resets the
                    journey.
                </p>
            </div>
        </aside>
    );
}

function MobileNavigation({
    role,
    currentUrl,
    open,
    onClose,
}: {
    role: Role;
    currentUrl: string;
    open: boolean;
    onClose: () => void;
}) {
    if (!open) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-40 md:hidden">
            <button
                type="button"
                aria-label="Close navigation"
                onClick={onClose}
                className="absolute inset-0 bg-text-primary/30"
            />
            <div className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-border-default bg-surface px-4 py-6 shadow-xl">
                <div className="mb-6 flex items-center justify-between px-2">
                    <Link
                        href="/"
                        onClick={onClose}
                        className="flex items-center gap-3"
                    >
                        <span className="flex size-9 items-center justify-center rounded-lg bg-brand-cobalt text-sm font-bold text-white">
                            QV
                        </span>
                        <span className="font-semibold text-text-primary">
                            QuotVeir
                        </span>
                    </Link>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md px-2 py-1 text-sm text-text-secondary hover:bg-surface-hover"
                    >
                        Close
                    </button>
                </div>
                <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.12em] text-text-muted uppercase">
                    {roleLabels[role]} workspace
                </p>
                <NavigationLinks
                    items={navigationByRole[role]}
                    currentUrl={currentUrl}
                    onNavigate={onClose}
                />
            </div>
        </div>
    );
}

export function AppLayout({
    children,
    title,
    description,
    actions,
}: {
    children: ReactNode;
    title: string;
    description?: string;
    actions?: ReactNode;
}) {
    const page = usePage();
    const url = page.url;
    const props = page.props as { auth?: Partial<Auth> } | undefined;
    const auth = props?.auth;
    const signedInUser = auth?.user ?? null;
    const account = signedInUser ?? mockUser;
    const roleFromUrl = url.startsWith('/client/')
        ? 'client'
        : url.startsWith('/provider/')
          ? 'provider'
          : null;
    const activeRole = isRole(auth?.activeRole) ? auth.activeRole : null;
    const fallbackRole: Role = auth?.clientProfile
        ? 'client'
        : auth?.providerProfile
          ? 'provider'
          : mockUser.activeRole;
    const role: Role = roleFromUrl ?? activeRole ?? fallbackRole;
    const availableRoles: Record<Role, boolean> = {
        client: auth ? Boolean(auth.clientProfile) : true,
        provider: auth ? Boolean(auth.providerProfile) : true,
    };
    const [mobileOpen, setMobileOpen] = useState(false);
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-canvas">
            <Sidebar role={role} currentUrl={url} />
            <MobileNavigation
                role={role}
                currentUrl={url}
                open={mobileOpen}
                onClose={() => setMobileOpen(false)}
            />

            <div className="md:pl-64">
                <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border-default bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
                    <button
                        type="button"
                        aria-label="Open navigation"
                        onClick={() => setMobileOpen(true)}
                        className="rounded-md border border-border-default px-3 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover md:hidden"
                    >
                        Menu
                    </button>

                    <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold text-text-primary">
                            {title}
                        </p>
                        {description && (
                            <p className="hidden truncate text-sm text-text-muted sm:block">
                                {description}
                            </p>
                        )}
                    </div>

                    <div className="hidden items-center gap-1 rounded-lg bg-surface-subtle p-1 sm:flex">
                        {(['client', 'provider'] as const).map((option) => (
                            <WorkspaceRoleLink
                                key={option}
                                option={option}
                                role={role}
                                signedIn={signedInUser !== null}
                                available={
                                    signedInUser === null ||
                                    availableRoles[option]
                                }
                                className={cn(
                                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                                    role === option
                                        ? 'bg-surface text-brand-cobalt-active shadow-sm'
                                        : 'text-text-secondary hover:text-text-primary',
                                )}
                            >
                                {roleLabels[option]}
                            </WorkspaceRoleLink>
                        ))}
                    </div>

                    <Link
                        href={`/${role}/notifications`}
                        className="relative rounded-md px-2 py-2 text-sm text-text-secondary hover:bg-surface-hover"
                        aria-label="Notifications"
                    >
                        <span aria-hidden="true">◔</span>
                        <span className="absolute top-1 right-1 size-2 rounded-full bg-status-danger" />
                    </Link>

                    <div className="relative border-l border-border-default pl-3">
                        <button
                            type="button"
                            aria-label="Open account menu"
                            aria-haspopup="menu"
                            aria-expanded={accountMenuOpen}
                            onClick={() =>
                                setAccountMenuOpen((isOpen) => !isOpen)
                            }
                            className="flex items-center gap-2 rounded-md p-1.5 text-left hover:bg-surface-hover"
                        >
                            <span className="hidden text-right sm:block">
                                <span className="block text-sm font-medium text-text-primary">
                                    {account.name}
                                </span>
                                <span className="block text-xs text-text-muted">
                                    {account.email}
                                </span>
                            </span>
                            <span className="flex size-8 items-center justify-center rounded-full bg-accent-cognac-soft text-xs font-semibold text-accent-cognac-strong">
                                AM
                            </span>
                        </button>
                        {accountMenuOpen && (
                            <div
                                role="menu"
                                aria-label="Account"
                                className="absolute top-full right-0 z-50 mt-2 grid w-64 gap-1 rounded-lg border border-border-default bg-surface p-2 shadow-lg"
                            >
                                <p className="px-3 py-2 text-sm font-medium text-text-primary">
                                    {account.name}
                                    <span className="block text-xs font-normal text-text-muted">
                                        {account.email}
                                    </span>
                                </p>
                                <Link
                                    href="/dashboard/profiles"
                                    role="menuitem"
                                    onClick={() => setAccountMenuOpen(false)}
                                    className="rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-surface-hover"
                                >
                                    Profiles and role
                                </Link>
                                <Link
                                    href="/provider/dashboard/business-profile"
                                    role="menuitem"
                                    onClick={() => setAccountMenuOpen(false)}
                                    className="rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-surface-hover"
                                >
                                    Provider business profile
                                </Link>
                                {signedInUser ? (
                                    <Link
                                        href={destroySession.url()}
                                        method="post"
                                        as="button"
                                        role="menuitem"
                                        onClick={() =>
                                            setAccountMenuOpen(false)
                                        }
                                        className="rounded-md px-3 py-2 text-left text-sm text-text-secondary hover:bg-surface-hover"
                                    >
                                        Sign out
                                    </Link>
                                ) : (
                                    <Link
                                        href="/login"
                                        role="menuitem"
                                        onClick={() =>
                                            setAccountMenuOpen(false)
                                        }
                                        className="rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-surface-hover"
                                    >
                                        Sign in
                                    </Link>
                                )}
                            </div>
                        )}
                    </div>
                </header>

                <div className="flex items-center gap-2 border-b border-border-default bg-canvas px-4 py-2 sm:hidden">
                    {(['client', 'provider'] as const).map((option) => (
                        <WorkspaceRoleLink
                            key={option}
                            option={option}
                            role={role}
                            signedIn={signedInUser !== null}
                            available={
                                signedInUser === null || availableRoles[option]
                            }
                            className={cn(
                                'flex-1 rounded-md border px-3 py-1.5 text-center text-sm font-medium',
                                role === option
                                    ? 'border-brand-cobalt-border bg-brand-cobalt-soft text-brand-cobalt-active'
                                    : 'border-border-default text-text-secondary',
                            )}
                        >
                            {roleLabels[option]}
                        </WorkspaceRoleLink>
                    ))}
                </div>

                <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    <div className="flex items-center gap-2">
                        <Badge tone="accent">Prototype</Badge>
                        {actions}
                    </div>
                    {children}
                </main>
            </div>
        </div>
    );
}

export function WorkspacePlaceholder({
    eyebrow,
    title,
    description,
    items,
}: {
    eyebrow: string;
    title: string;
    description: string;
    items: { label: string; detail: string }[];
}) {
    return (
        <AppLayout title={title} description={description}>
            <div className="space-y-6">
                <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-brand-cobalt uppercase">
                        {eyebrow}
                    </p>
                    <h1 className="mt-2 text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
                        {title}
                    </h1>
                    <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-secondary">
                        {description}
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => (
                        <div
                            key={item.label}
                            className="rounded-lg border border-border-default bg-surface p-5"
                        >
                            <h2 className="text-base font-semibold text-text-primary">
                                {item.label}
                            </h2>
                            <p className="mt-2 text-base leading-relaxed text-text-secondary">
                                {item.detail}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
