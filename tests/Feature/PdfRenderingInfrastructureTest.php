<?php

use App\Exceptions\PdfRenderingException;
use App\Exceptions\PrivateStorageException;
use App\Models\User;
use App\Pdf\PdfRenderer;
use App\Policies\PrivateObjectPolicy;
use App\Storage\PrivateObjectStorage;
use Dompdf\Dompdf;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

afterEach(function () {
    Storage::forgetDisk(PrivateObjectStorage::DISK);
});

test('configures secure reusable pdf rendering defaults', function () {
    expect(config('dompdf.show_warnings'))->toBeFalse();
    expect(config('dompdf.options'))->toMatchArray([
        'pdf_backend' => 'CPDF',
        'default_paper_size' => 'a4',
        'default_paper_orientation' => 'portrait',
        'default_font' => 'DejaVu Sans',
        'default_media_type' => 'print',
        'enable_php' => false,
        'enable_javascript' => false,
        'enable_remote' => false,
        'enable_font_subsetting' => true,
        'enable_html5_parser' => true,
    ]);

    $fontDirectory = config('dompdf.options.font_dir');
    $fontCache = config('dompdf.options.font_cache');

    expect($fontDirectory)->toBe(storage_path('app/private/dompdf/fonts'));
    expect($fontCache)->toBe(storage_path('app/private/dompdf/fonts'));
    expect($fontDirectory)->not->toStartWith(public_path());
    expect($fontCache)->not->toStartWith(public_path());

    $options = app('dompdf')->getOptions();

    expect($options->getPdfBackend())->toBe('CPDF');
    expect($options->getDefaultFont())->toBe('DejaVu Sans');
    expect($options->getDefaultPaperSize())->toBe('a4');
    expect($options->getDefaultPaperOrientation())->toBe('portrait');
    expect($options->getChroot())->toContain(realpath(base_path()));
    expect($options->getFontDir())->toBe($fontDirectory);
    expect($options->getFontCache())->toBe($fontCache);
    expect($options->isFontSubsettingEnabled())->toBeTrue();
    expect($options->isPhpEnabled())->toBeFalse();
    expect($options->isJavascriptEnabled())->toBeFalse();
    expect($options->isRemoteEnabled())->toBeFalse();
});

test('renders a valid generic sample pdf with embedded typography', function () {
    $html = <<<'HTML'
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@page { margin: 24mm; }
body { font-family: "DejaVu Sans", sans-serif; font-size: 11pt; }
h1 { font-size: 20pt; font-weight: bold; }
</style>
</head>
<body>
<h1>Generic PDF rendering sample</h1>
<p>Typography verification: — € £ naïve façade.</p>
</body>
</html>
HTML;

    $pdf = app(PdfRenderer::class)->render($html);

    expect($pdf)
        ->toStartWith(PdfRenderer::PDF_HEADER)
        ->toContain('/Type /Catalog')
        ->toContain('/Type /Pages')
        ->toContain('DejaVuSans')
        ->toContain('DejaVuSans-Bold')
        ->not->toContain('/JavaScript');
    expect(trim($pdf))->toEndWith('%%EOF');
    expect(pdfPageCount($pdf))->toBe(1);
    expectPdfMediaBox($pdf, 595.28, 841.89);
    expect((new finfo(FILEINFO_MIME_TYPE))->buffer($pdf))->toBe(PdfRenderer::MIME_TYPE);
});

test('supports page size and orientation options', function () {
    $renderer = app(PdfRenderer::class);

    $defaultPortrait = $renderer->render('<p>Default A4 portrait sample</p>');
    $landscape = $renderer->render('<p>Landscape sample</p>', 'A4', 'LANDSCAPE');
    $letter = $renderer->render('<p>Letter portrait sample</p>', 'letter', 'portrait');
    $legalLandscape = $renderer->render('<p>Legal landscape sample</p>', 'legal', 'landscape');

    expectPdfMediaBox($defaultPortrait, 595.28, 841.89);
    expectPdfMediaBox($landscape, 841.89, 595.28);
    expectPdfMediaBox($letter, 612.0, 792.0);
    expectPdfMediaBox($legalLandscape, 1008.0, 612.0);
});

test('renders multi-page sample content', function () {
    $html = <<<'HTML'
<div style="page-break-after: always;"><h1>Generic page one</h1></div>
<div style="page-break-after: always;"><h1>Generic page two</h1></div>
<div><h1>Generic page three</h1></div>
HTML;

    $pdf = app(PdfRenderer::class)->render($html);

    expect(pdfPageCount($pdf))->toBe(3);
    expect(pdfMediaBoxes($pdf))->not->toBeEmpty();
    expectPdfMediaBox($pdf, 595.28, 841.89);
});

test('is reusable without leaking rendering state across requests', function () {
    $renderer = app(PdfRenderer::class);

    $first = $renderer->render('<p>First generic render</p>', 'a4', 'portrait');
    $second = $renderer->render(
        '<div style="page-break-after: always;">Second page one</div><div>Second page two</div>',
        'letter',
        'landscape',
    );
    $firstRetry = $renderer->render('<p>First generic render</p>', 'a4', 'portrait');

    expect(pdfPageCount($first))->toBe(1);
    expect(pdfPageCount($second))->toBe(2);
    expect(pdfPageCount($firstRetry))->toBe(1);
    expectPdfMediaBox($first, 595.28, 841.89);
    expectPdfMediaBox($second, 792.0, 612.0);
    expectPdfMediaBox($firstRetry, 595.28, 841.89);
    expect($first)->toStartWith(PdfRenderer::PDF_HEADER);
    expect($firstRetry)->toStartWith(PdfRenderer::PDF_HEADER);
});

test('rejects invalid html content', function (string $html, string $message) {
    expect(fn () => app(PdfRenderer::class)->render($html))
        ->toThrow(InvalidArgumentException::class, $message);
})->with([
    'empty' => ['', 'The PDF HTML content must not be empty.'],
    'whitespace' => [" \n\t ", 'The PDF HTML content must not be empty.'],
    'invalid utf8' => ["<p>\xC3\x28</p>", 'The PDF HTML content must be valid UTF-8.'],
    'null byte' => ["<p>bad\x00value</p>", 'The PDF HTML content contains unsupported control characters.'],
    'control character' => ["<p>bad\x07value</p>", 'The PDF HTML content contains unsupported control characters.'],
    'too large' => [str_repeat('a', PdfRenderer::MAX_HTML_BYTES + 1), 'The PDF HTML content is too large.'],
]);

test('rejects invalid page sizes and orientations', function (string $paperSize, string $orientation, string $message) {
    expect(fn () => app(PdfRenderer::class)->render('<p>Generic sample</p>', $paperSize, $orientation))
        ->toThrow(InvalidArgumentException::class, $message);
})->with([
    'empty paper size' => ['', 'portrait', 'The PDF paper size is not supported.'],
    'unknown paper size' => ['unknown', 'portrait', 'The PDF paper size is not supported.'],
    'injected paper size' => ['a4; evil', 'portrait', 'The PDF paper size is not supported.'],
    'empty orientation' => ['a4', '', 'The PDF page orientation is not supported.'],
    'unknown orientation' => ['a4', 'sideways', 'The PDF page orientation is not supported.'],
    'injected orientation' => ['a4', 'portrait; evil', 'The PDF page orientation is not supported.'],
]);

test('accepts html at the maximum length boundary', function () {
    $prefix = '<p>Boundary</p><!-- ';
    $suffix = ' -->';
    $html = $prefix.str_repeat('a', PdfRenderer::MAX_HTML_BYTES - strlen($prefix) - strlen($suffix)).$suffix;

    expect(strlen($html))->toBe(PdfRenderer::MAX_HTML_BYTES);

    $pdf = app(PdfRenderer::class)->render($html);

    expect($pdf)->toStartWith(PdfRenderer::PDF_HEADER);
    expect(pdfPageCount($pdf))->toBe(1);
});

test('keeps scripts php and remote content inert during rendering', function () {
    $phpExecutionMarker = '/tmp/opencode/quotveir-pdf-php-'.Str::uuid().'.txt';
    @unlink($phpExecutionMarker);

    $html = <<<HTML
<!doctype html>
<html>
<head>
<style>
@font-face { font-family: Remote; src: url("https://example.invalid/font.ttf"); }
</style>
</head>
<body>
<script>alert("x")</script>
<script type="text/php">
file_put_contents('{$phpExecutionMarker}', 'executed');
</script>
<p>Safe generic sample</p>
<img src="https://example.invalid/image.png">
</body>
</html>
HTML;

    try {
        $pdf = app(PdfRenderer::class)->render($html);

        expect($pdf)
            ->toStartWith(PdfRenderer::PDF_HEADER)
            ->not->toContain('/JavaScript')
            ->not->toContain('/JS')
            ->not->toContain('example.invalid');
        expect(pdfPageCount($pdf))->toBe(1);
        expect(File::exists($phpExecutionMarker))->toBeFalse();
    } finally {
        @unlink($phpExecutionMarker);
    }
});

test('wraps rendering provider failures in a safe exception', function () {
    $dompdf = Mockery::mock(Dompdf::class);
    $dompdf->shouldReceive('loadHtml')
        ->once()
        ->with('<p>Secret document content</p>', 'UTF-8')
        ->andReturnNull();
    $dompdf->shouldReceive('setPaper')
        ->once()
        ->with('a4', 'portrait')
        ->andReturnSelf();
    $dompdf->shouldReceive('render')
        ->once()
        ->andThrow(new RuntimeException('Provider secret detail /var/www/private/template'));
    app()->instance('dompdf', $dompdf);

    $exception = null;

    try {
        app(PdfRenderer::class)->render('<p>Secret document content</p>');
    } catch (PdfRenderingException $caught) {
        $exception = $caught;
    }

    expect($exception)->toBeInstanceOf(PdfRenderingException::class);
    expect($exception?->getMessage())->toBe('The PDF document could not be rendered.');
    expect($exception?->getMessage())
        ->not->toContain('Secret document content')
        ->not->toContain('/var/www/private/template');
    expect($exception?->getPrevious())->toBeNull();
});

test('rejects unavailable wrappers and non-private font storage safely', function () {
    app()->instance('dompdf.wrapper', new stdClass);

    expect(fn () => app(PdfRenderer::class)->render('<p>Generic sample</p>'))
        ->toThrow(PdfRenderingException::class, 'The PDF document could not be rendered.');

    $publicFontDirectory = public_path('__quotveir_pdf_fonts_'.Str::lower(Str::random(8)));
    config([
        'dompdf.options.font_dir' => $publicFontDirectory,
        'dompdf.options.font_cache' => $publicFontDirectory,
    ]);

    expect(fn () => app(PdfRenderer::class)->render('<p>Generic sample</p>'))
        ->toThrow(PdfRenderingException::class, 'The PDF font storage is not private.');
    expect(is_dir($publicFontDirectory))->toBeFalse();
});

test('keeps rendered documents owner-authorized and unavailable without authorization', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $owner = User::factory()->create();
    $other = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);
    $pdf = app(PdfRenderer::class)->render('<h1>Generic private document</h1>');
    $file = pdfTestUploadedFile($pdf);

    try {
        $metadata = $storage->store($owner, $file);
    } finally {
        @unlink($file->getRealPath());
    }

    $key = $metadata['key'];

    expect($metadata['mime_type'])->toBe('application/pdf');
    expect($key)->toStartWith("owners/{$owner->id}/objects/");
    expect($storage->metadata($owner, $key)['size'])->toBe(strlen($pdf));
    expect($storage->temporaryUrl($owner, $key))->toContain($key);

    expect(Gate::forUser($other)->allows(PrivateObjectPolicy::ACCESS_ABILITY, $key))->toBeFalse();
    expect(fn () => $storage->metadata($other, $key))->toThrow(AuthorizationException::class);
    expect(fn () => $storage->temporaryUrl($other, $key))->toThrow(AuthorizationException::class);
    expect(fn () => $storage->delete($other, $key))->toThrow(AuthorizationException::class);
    expect(Storage::disk(PrivateObjectStorage::DISK)->exists($key))->toBeTrue();

    $storage->delete($owner, $key);

    expect(Storage::disk(PrivateObjectStorage::DISK)->exists($key))->toBeFalse();
    expect(fn () => $storage->metadata($owner, $key))
        ->toThrow(PrivateStorageException::class, 'The private file metadata could not be retrieved.');
});

test('keeps pdf rendering infrastructure generic without business templates delivery or http routes', function () {
    $pdfClasses = collect(File::files(app_path('Pdf')))
        ->map(fn ($file) => $file->getFilenameWithoutExtension())
        ->sort()
        ->values()
        ->all();

    expect($pdfClasses)->toBe(['PdfRenderer']);
    expect(is_dir(resource_path('views/pdf')))->toBeFalse();
    expect(method_exists(PdfRenderer::class, 'save'))->toBeFalse();
    expect(method_exists(PdfRenderer::class, 'download'))->toBeFalse();
    expect(method_exists(PdfRenderer::class, 'stream'))->toBeFalse();
    expect(method_exists(PdfRenderer::class, 'deliver'))->toBeFalse();

    foreach (['quotations', 'invoices', 'pdf_documents'] as $excludedTable) {
        expect(Schema::hasTable($excludedTable))->toBeFalse();
    }

    $businessViews = collect(File::allFiles(resource_path('views')))
        ->filter(fn ($file) => preg_match('/pdf|quotation|invoice/i', $file->getRelativePathname()) === 1);

    expect($businessViews)->toBeEmpty();

    $pdfJobs = collect(File::files(app_path('Jobs')))
        ->filter(fn ($file) => str_contains(strtolower($file->getFilenameWithoutExtension()), 'pdf'));

    expect($pdfJobs)->toBeEmpty();

    $pdfRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => preg_match('/pdf/i', $route->uri()) === 1
            || preg_match('/pdf/i', (string) $route->getName()) === 1);

    expect($pdfRoutes)->toBeEmpty();

    Mail::fake();
    Queue::fake();
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $pdf = app(PdfRenderer::class)->render('<p>Generic infrastructure sample</p>');

    expect($pdf)->toStartWith(PdfRenderer::PDF_HEADER);
    expect(Storage::disk(PrivateObjectStorage::DISK)->allFiles())->toBeEmpty();
    Mail::assertNothingSent();
    Queue::assertNothingPushed();

    $this->get('/pdf/sample')->assertNotFound();
    $this->post('/pdf/render')->assertNotFound();
    $this->get('/quotations/1/pdf')->assertNotFound();
    $this->get('/invoices/1/pdf')->assertNotFound();
});

/**
 * @return array<int, array{0: float, 1: float, 2: float, 3: float}>
 */
function pdfMediaBoxes(string $pdf): array
{
    preg_match_all(
        '/\/MediaBox\s*\[\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*\]/',
        $pdf,
        $matches,
        PREG_SET_ORDER,
    );

    return array_map(
        fn (array $match): array => array_map('floatval', array_slice($match, 1, 4)),
        $matches,
    );
}

function pdfPageCount(string $pdf): int
{
    return preg_match_all('/\/Type\s*\/Page\b/', $pdf);
}

function expectPdfMediaBox(string $pdf, float $width, float $height): void
{
    $boxes = pdfMediaBoxes($pdf);

    expect($boxes)->not->toBeEmpty();
    expect(count($boxes))->toBeGreaterThanOrEqual(pdfPageCount($pdf));

    foreach ($boxes as $box) {
        expect(abs($box[0]))->toBeLessThan(0.05);
        expect(abs($box[1]))->toBeLessThan(0.05);
        expect(abs(($box[2] - $box[0]) - $width))->toBeLessThan(0.05);
        expect(abs(($box[3] - $box[1]) - $height))->toBeLessThan(0.05);
    }
}

function pdfTestUploadedFile(string $content): UploadedFile
{
    $path = tempnam(sys_get_temp_dir(), 'quotveir-pdf-test-');

    if ($path === false) {
        throw new RuntimeException('Unable to create a temporary PDF upload fixture.');
    }

    file_put_contents($path, $content);

    return new UploadedFile($path, 'generic-sample.pdf', 'application/pdf', null, true);
}
