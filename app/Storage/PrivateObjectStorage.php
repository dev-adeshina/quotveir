<?php

namespace App\Storage;

use App\Exceptions\PrivateStorageException;
use App\Models\User;
use App\Policies\PrivateObjectPolicy;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Auth\Access\Gate;
use Illuminate\Contracts\Filesystem\Factory as FilesystemFactory;
use Illuminate\Contracts\Filesystem\Filesystem as FilesystemContract;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Throwable;

class PrivateObjectStorage
{
    public const DISK = 's3';

    public const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

    public const MAX_STORAGE_KEY_LENGTH = 255;

    public const DEFAULT_TEMPORARY_URL_TTL_SECONDS = 300;

    public const MIN_TEMPORARY_URL_TTL_SECONDS = 1;

    public const MAX_TEMPORARY_URL_TTL_SECONDS = 3600;

    /**
     * @var array<string, string>
     */
    public const ALLOWED_MIME_EXTENSIONS = [
        'application/pdf' => 'pdf',
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function __construct(
        private readonly FilesystemFactory $filesystems,
        private readonly Gate $gate,
    ) {}

    /**
     * @return array{key: string, mime_type: string, size: int, last_modified: int, visibility: string}
     *
     * @throws InvalidArgumentException
     * @throws PrivateStorageException
     */
    public function store(User $owner, UploadedFile $file): array
    {
        if (! $owner->exists || (int) $owner->getKey() <= 0) {
            throw new InvalidArgumentException('The object owner must be a persisted user.');
        }

        [$contents, $mimeType, $extension] = $this->validateUpload($file);

        $key = sprintf(
            'owners/%d/objects/%s.%s',
            (int) $owner->getKey(),
            (string) Str::uuid(),
            $extension,
        );

        $this->assertValidStorageKey($key);

        try {
            $stored = $this->disk()->put($key, $contents, [
                'visibility' => FilesystemContract::VISIBILITY_PRIVATE,
                'ContentType' => $mimeType,
            ]);
        } catch (Throwable) {
            throw new PrivateStorageException('The private file could not be stored.');
        }

        if ($stored !== true) {
            throw new PrivateStorageException('The private file could not be stored.');
        }

        return $this->metadata($owner, $key);
    }

    /**
     * @return array{key: string, mime_type: string, size: int, last_modified: int, visibility: string}
     *
     * @throws InvalidArgumentException
     * @throws PrivateStorageException
     * @throws AuthorizationException
     */
    public function metadata(User $actor, string $key): array
    {
        $this->assertValidStorageKey($key);
        $this->authorize($actor, $key);

        try {
            $disk = $this->disk();

            if (! $disk->exists($key)) {
                throw new PrivateStorageException('The private file metadata could not be retrieved.');
            }

            $mimeType = $disk->mimeType($key);

            if (! is_string($mimeType) || $mimeType === '') {
                throw new PrivateStorageException('The private file metadata could not be retrieved.');
            }

            $visibility = $disk->getVisibility($key);

            if ($visibility !== FilesystemContract::VISIBILITY_PRIVATE) {
                throw new PrivateStorageException('The private file metadata could not be retrieved.');
            }

            return [
                'key' => $key,
                'mime_type' => $mimeType,
                'size' => (int) $disk->size($key),
                'last_modified' => (int) $disk->lastModified($key),
                'visibility' => $visibility,
            ];
        } catch (PrivateStorageException $exception) {
            throw $exception;
        } catch (Throwable) {
            throw new PrivateStorageException('The private file metadata could not be retrieved.');
        }
    }

    /**
     * @throws InvalidArgumentException
     * @throws PrivateStorageException
     * @throws AuthorizationException
     */
    public function delete(User $actor, string $key): void
    {
        $this->assertValidStorageKey($key);
        $this->authorize($actor, $key);

        try {
            $disk = $this->disk();

            if (! $disk->exists($key)) {
                return;
            }

            $deleted = $disk->delete($key);
        } catch (Throwable) {
            throw new PrivateStorageException('The private file could not be deleted.');
        }

        if ($deleted !== true) {
            throw new PrivateStorageException('The private file could not be deleted.');
        }
    }

    /**
     * @throws InvalidArgumentException
     * @throws PrivateStorageException
     * @throws AuthorizationException
     */
    public function temporaryUrl(User $actor, string $key, int $ttlSeconds = self::DEFAULT_TEMPORARY_URL_TTL_SECONDS): string
    {
        $this->assertValidStorageKey($key);
        $this->authorize($actor, $key);

        if ($ttlSeconds < self::MIN_TEMPORARY_URL_TTL_SECONDS
            || $ttlSeconds > self::MAX_TEMPORARY_URL_TTL_SECONDS) {
            throw new InvalidArgumentException('The temporary file URL lifetime is not allowed.');
        }

        try {
            $disk = $this->disk();

            if (! $disk->exists($key)) {
                throw new PrivateStorageException('The temporary file URL could not be generated.');
            }

            $url = $disk->temporaryUrl($key, now()->addSeconds($ttlSeconds));
        } catch (PrivateStorageException $exception) {
            throw $exception;
        } catch (Throwable) {
            throw new PrivateStorageException('The temporary file URL could not be generated.');
        }

        if ($url === '') {
            throw new PrivateStorageException('The temporary file URL could not be generated.');
        }

        return $url;
    }

    public static function isValidStorageKey(string $key): bool
    {
        return $key !== ''
            && strlen($key) <= self::MAX_STORAGE_KEY_LENGTH
            && ! in_array('..', explode('/', $key), true)
            && preg_match('#^[A-Za-z0-9][A-Za-z0-9._-]*(?:/[A-Za-z0-9][A-Za-z0-9._-]*)*$#', $key) === 1;
    }

    /**
     * @throws InvalidArgumentException
     */
    private function assertValidStorageKey(string $key): void
    {
        if (! self::isValidStorageKey($key)) {
            throw new InvalidArgumentException('The storage key is invalid.');
        }
    }

    /**
     * @throws AuthorizationException
     */
    private function authorize(User $actor, string $key): void
    {
        $this->gate->forUser($actor)->authorize(PrivateObjectPolicy::ACCESS_ABILITY, $key);
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     *
     * @throws InvalidArgumentException
     */
    private function validateUpload(UploadedFile $file): array
    {
        if (! $file->isValid()) {
            throw new InvalidArgumentException('The uploaded file is invalid.');
        }

        $path = $file->getRealPath();

        if ($path === false || ! is_file($path)) {
            throw new InvalidArgumentException('The uploaded file is invalid.');
        }

        $size = filesize($path);

        if ($size === false || $size < 1 || $size > self::MAX_FILE_SIZE_BYTES) {
            throw new InvalidArgumentException('The uploaded file size is not allowed.');
        }

        $mimeType = $file->getMimeType();

        if (! is_string($mimeType) || ! isset(self::ALLOWED_MIME_EXTENSIONS[$mimeType])) {
            throw new InvalidArgumentException('The uploaded file type is not allowed.');
        }

        $contents = file_get_contents($path);

        if ($contents === false || strlen($contents) !== $size) {
            throw new InvalidArgumentException('The uploaded file could not be read.');
        }

        return [$contents, $mimeType, self::ALLOWED_MIME_EXTENSIONS[$mimeType]];
    }

    /**
     * @throws PrivateStorageException
     */
    private function disk(): FilesystemAdapter
    {
        try {
            $disk = $this->filesystems->disk(self::DISK);
        } catch (Throwable) {
            throw new PrivateStorageException('The private storage disk is unavailable.');
        }

        if (! $disk instanceof FilesystemAdapter) {
            throw new PrivateStorageException('The private storage disk is unavailable.');
        }

        return $disk;
    }
}
