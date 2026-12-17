<?php

namespace App\Pdf;

use App\Exceptions\PdfRenderingException;
use Dompdf\Adapter\CPDF;
use Illuminate\Contracts\Container\Container;
use Illuminate\Filesystem\Filesystem;
use InvalidArgumentException;
use Throwable;

class PdfRenderer
{
    public const MIME_TYPE = 'application/pdf';

    public const PDF_HEADER = '%PDF-';

    public const DEFAULT_PAPER_SIZE = 'a4';

    public const DEFAULT_ORIENTATION = 'portrait';

    /**
     * @var array<int, string>
     */
    public const VALID_ORIENTATIONS = [
        'portrait',
        'landscape',
    ];

    public const MAX_HTML_BYTES = 100_000;

    public function __construct(
        private readonly Container $container,
        private readonly Filesystem $files,
    ) {}

    /**
     * @throws InvalidArgumentException
     * @throws PdfRenderingException
     */
    public function render(
        string $html,
        string $paperSize = self::DEFAULT_PAPER_SIZE,
        string $orientation = self::DEFAULT_ORIENTATION,
    ): string {
        $this->validateHtml($html);
        $paperSize = $this->normalizePaperSize($paperSize);
        $orientation = $this->normalizeOrientation($orientation);

        try {
            $this->ensureFontDirectoriesExist();
            $pdf = $this->container->make('dompdf.wrapper');

            $pdf->loadHTML($html, 'UTF-8');
            $pdf->setPaper($paperSize, $orientation);
            $output = $pdf->output();
        } catch (PdfRenderingException $exception) {
            throw $exception;
        } catch (Throwable) {
            throw new PdfRenderingException('The PDF document could not be rendered.');
        }

        if (! str_starts_with($output, self::PDF_HEADER)
            || ! str_ends_with(trim($output), '%%EOF')) {
            throw new PdfRenderingException('The PDF document could not be rendered.');
        }

        return $output;
    }

    /**
     * @throws InvalidArgumentException
     */
    private function validateHtml(string $html): void
    {
        if (trim($html) === '') {
            throw new InvalidArgumentException('The PDF HTML content must not be empty.');
        }

        if (strlen($html) > self::MAX_HTML_BYTES) {
            throw new InvalidArgumentException('The PDF HTML content is too large.');
        }

        if (! mb_check_encoding($html, 'UTF-8')) {
            throw new InvalidArgumentException('The PDF HTML content must be valid UTF-8.');
        }

        if (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $html) === 1) {
            throw new InvalidArgumentException('The PDF HTML content contains unsupported control characters.');
        }
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizePaperSize(string $paperSize): string
    {
        $paperSize = strtolower(trim($paperSize));

        if ($paperSize === '' || ! array_key_exists($paperSize, CPDF::$PAPER_SIZES)) {
            throw new InvalidArgumentException('The PDF paper size is not supported.');
        }

        return $paperSize;
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeOrientation(string $orientation): string
    {
        $orientation = strtolower(trim($orientation));

        if (! in_array($orientation, self::VALID_ORIENTATIONS, true)) {
            throw new InvalidArgumentException('The PDF page orientation is not supported.');
        }

        return $orientation;
    }

    /**
     * @throws PdfRenderingException
     */
    private function ensureFontDirectoriesExist(): void
    {
        $fontDirectory = config('dompdf.options.font_dir');
        $fontCache = config('dompdf.options.font_cache');

        if (! is_string($fontDirectory) || $fontDirectory === ''
            || ! is_string($fontCache) || $fontCache === '') {
            throw new PdfRenderingException('The PDF font storage is not configured.');
        }

        $publicPath = rtrim(public_path(), DIRECTORY_SEPARATOR);

        foreach (array_unique([$fontDirectory, $fontCache]) as $directory) {
            $normalizedDirectory = rtrim($directory, DIRECTORY_SEPARATOR);

            if ($normalizedDirectory === $publicPath
                || str_starts_with($normalizedDirectory, $publicPath.DIRECTORY_SEPARATOR)) {
                throw new PdfRenderingException('The PDF font storage is not private.');
            }

            $this->files->ensureDirectoryExists($directory);
        }
    }
}
