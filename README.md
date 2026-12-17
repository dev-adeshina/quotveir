# Quotveir

Quotveir is a Laravel and React monolith for independent service providers and their clients.

The project covers service quotations, invoices, external payment proof, project milestones,
project chat, notifications, and VPS deployment. Detailed product and implementation context is
available in [context/](context/).

## Technology

- Laravel and PHP
- React and TypeScript
- Inertia
- MySQL
- Laravel Reverb
- Vite

## Local development

Install the PHP and JavaScript dependencies, then start the application and Vite development server:

```bash
composer install
npm install
php artisan serve
npm run dev
```

Run the available checks before submitting changes:

```bash
npm run check
npm run types:check
php artisan test --compact
```
