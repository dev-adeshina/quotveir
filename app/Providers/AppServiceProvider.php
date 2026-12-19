<?php

namespace App\Providers;

use App\Console\Commands\QueueWorkCommand;
use App\Domain\Access\GuestAccessGrant;
use App\Domain\ServiceRequests\ServiceRequest;
use App\Models\User;
use App\Policies\GuestAccessGrantPolicy;
use App\Policies\PrivateObjectPolicy;
use App\Policies\ServiceRequestPolicy;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Middleware\RedirectIfAuthenticated;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(QueueWorkCommand::class, function (Application $app): QueueWorkCommand {
            return new QueueWorkCommand($app['queue.worker'], $app['cache.store']);
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        Gate::policy(GuestAccessGrant::class, GuestAccessGrantPolicy::class);
        Gate::policy(ServiceRequest::class, ServiceRequestPolicy::class);

        Gate::define(PrivateObjectPolicy::ACCESS_ABILITY, function (User $user, string $storageKey): bool {
            return (new PrivateObjectPolicy)->access($user, $storageKey);
        });

        RateLimiter::for('login', function (Request $request) {
            $email = $request->input('email');
            $key = is_string($email) ? Str::lower(trim($email)) : '';

            return Limit::perMinute(5)->by(Str::transliterate($key.'|'.$request->ip()));
        });

        RedirectIfAuthenticated::redirectUsing(function (Request $request): string {
            $user = $request->user();

            if ($user instanceof MustVerifyEmail && ! $user->hasVerifiedEmail()) {
                return route('verification.notice');
            }

            return route('home');
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
