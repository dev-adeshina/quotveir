<?php

use App\Exceptions\PrivateStorageException;
use App\Models\User;
use App\Policies\PrivateObjectPolicy;
use App\Storage\PrivateObjectStorage;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Auth\Access\Gate as GateContract;
use Illuminate\Contracts\Filesystem\Factory as FilesystemFactory;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

afterEach(function () {
    Storage::forgetDisk(PrivateObjectStorage::DISK);
});

test('configures s3-compatible private storage without committed credentials', function () {
    $environmentExample = File::get(base_path('.env.example'));

    expect($environmentExample)
        ->toContain('FILESYSTEM_DISK=s3')
        ->toContain('AWS_DEFAULT_REGION=us-east-1')
        ->toMatch('/^AWS_ACCESS_KEY_ID=\s*$/m')
        ->toMatch('/^AWS_SECRET_ACCESS_KEY=\s*$/m')
        ->toMatch('/^AWS_BUCKET=\s*$/m')
        ->toMatch('/^AWS_ENDPOINT=\s*$/m')
        ->toContain('AWS_USE_PATH_STYLE_ENDPOINT=false');

    $diskConfig = config('filesystems.disks.s3');

    expect($diskConfig)->toMatchArray([
        'driver' => 's3',
        'region' => 'us-east-1',
        'visibility' => 'private',
        'throw' => true,
        'use_path_style_endpoint' => false,
    ]);
    expect($diskConfig)->not->toHaveKey('url');
    expect(PrivateObjectStorage::DISK)->toBe('s3');
});

test('resolves the private s3 disk with signed short-lived temporary urls', function () {
    config([
        'filesystems.disks.s3.key' => 'test-access-key',
        'filesystems.disks.s3.secret' => 'test-secret-key',
        'filesystems.disks.s3.bucket' => 'quotveir-private',
        'filesystems.disks.s3.region' => 'us-east-1',
        'filesystems.disks.s3.endpoint' => 'https://s3.example.test',
        'filesystems.disks.s3.use_path_style_endpoint' => true,
    ]);

    Storage::forgetDisk(PrivateObjectStorage::DISK);

    $disk = Storage::disk(PrivateObjectStorage::DISK);

    expect($disk)->toBeInstanceOf(AwsS3V3Adapter::class);
    expect($disk->providesTemporaryUrls())->toBeTrue();

    $url = $disk->temporaryUrl(
        'owners/1/objects/00000000-0000-0000-0000-000000000001.pdf',
        now()->addMinutes(5),
    );

    expect($url)
        ->toStartWith('https://s3.example.test/quotveir-private/owners/1/objects/')
        ->toContain('X-Amz-Expires=300')
        ->toContain('X-Amz-Signature=');
});

test('stores, reads metadata for, and deletes a private object', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $content = storagePdfContent('private object content');
    $storage = app(PrivateObjectStorage::class);

    $metadata = $storage->store(
        $user,
        uploadedStorageFile('../../invoice.pdf', $content, 'application/pdf'),
    );

    expect($metadata['key'])
        ->toMatch('#^owners/'.$user->id.'/objects/[0-9a-f-]{36}\.pdf$#')
        ->not->toContain('invoice');
    expect($metadata['mime_type'])->toBe('application/pdf');
    expect($metadata['size'])->toBe(strlen($content));
    expect($metadata['last_modified'])->toBeInt();
    expect($metadata['visibility'])->toBe('private');
    expect(Storage::disk(PrivateObjectStorage::DISK)->get($metadata['key']))->toBe($content);
    expect(Storage::disk(PrivateObjectStorage::DISK)->getVisibility($metadata['key']))->toBe('private');
    expect($storage->metadata($user, $metadata['key']))->toEqual($metadata);

    $storage->delete($user, $metadata['key']);

    expect(Storage::disk(PrivateObjectStorage::DISK)->exists($metadata['key']))->toBeFalse();
    expect(fn () => $storage->metadata($user, $metadata['key']))
        ->toThrow(PrivateStorageException::class, 'The private file metadata could not be retrieved.');
});

test('validates file content and derives storage extensions from detected mime types', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);

    $metadata = $storage->store(
        $user,
        uploadedStorageFile('../../photo.mp4', storagePngContent(), 'video/mp4'),
    );

    expect($metadata['mime_type'])->toBe('image/png');
    expect($metadata['key'])->toEndWith('.png');
    expect($metadata['key'])->not->toContain('photo');
    expect($metadata['visibility'])->toBe('private');
    expect(array_key_exists('video/mp4', PrivateObjectStorage::ALLOWED_MIME_EXTENSIONS))->toBeFalse();
});

test('rejects invalid uploads without persisting objects', function (string $name, string $content, string $clientMime) {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);
    $file = uploadedStorageFile($name, $content, $clientMime);

    expect(fn () => $storage->store($user, $file))->toThrow(InvalidArgumentException::class);
    expect(Storage::disk(PrivateObjectStorage::DISK)->allFiles())->toBeEmpty();
})->with([
    'disguised script' => ['invoice.pdf', '<script>alert("x")</script>', 'application/pdf'],
    'video' => ['clip.mp4', "\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom", 'video/mp4'],
    'empty file' => ['empty.pdf', '', 'application/pdf'],
]);

test('rejects invalid upload errors and unsaved owners', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $storage = app(PrivateObjectStorage::class);
    $user = User::factory()->create();

    $partialUpload = uploadedStorageFile(
        'partial.pdf',
        storagePdfContent(),
        'application/pdf',
        UPLOAD_ERR_PARTIAL,
    );

    expect(fn () => $storage->store($user, $partialUpload))
        ->toThrow(InvalidArgumentException::class, 'The uploaded file is invalid.');

    $unsavedUser = new User;

    expect(fn () => $storage->store(
        $unsavedUser,
        uploadedStorageFile('valid.pdf', storagePdfContent(), 'application/pdf'),
    ))->toThrow(InvalidArgumentException::class, 'The object owner must be a persisted user.');

    expect(Storage::disk(PrivateObjectStorage::DISK)->allFiles())->toBeEmpty();
});

test('enforces file size boundaries', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);
    $header = storagePdfContent();
    $maxContent = str_pad(
        $header,
        PrivateObjectStorage::MAX_FILE_SIZE_BYTES,
        "\n",
    );

    expect(strlen($maxContent))->toBe(PrivateObjectStorage::MAX_FILE_SIZE_BYTES);

    $metadata = $storage->store(
        $user,
        uploadedStorageFile('maximum.pdf', $maxContent, 'application/pdf'),
    );

    expect($metadata['size'])->toBe(PrivateObjectStorage::MAX_FILE_SIZE_BYTES);

    $oversized = $maxContent."\n";

    expect(fn () => $storage->store(
        $user,
        uploadedStorageFile('oversized.pdf', $oversized, 'application/pdf'),
    ))->toThrow(InvalidArgumentException::class, 'The uploaded file size is not allowed.');
});

test('rejects unsafe storage keys', function (string $key) {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);

    expect(PrivateObjectStorage::isValidStorageKey($key))->toBeFalse();
    expect(Gate::forUser($user)->allows(PrivateObjectPolicy::ACCESS_ABILITY, $key))->toBeFalse();
    expect(fn () => $storage->metadata($user, $key))->toThrow(InvalidArgumentException::class);
    expect(fn () => $storage->delete($user, $key))->toThrow(InvalidArgumentException::class);
    expect(fn () => $storage->temporaryUrl($user, $key))->toThrow(InvalidArgumentException::class);
})->with([
    'empty' => '',
    'whitespace' => '   ',
    'leading slash' => '/owners/1/objects/file.pdf',
    'trailing slash' => 'owners/1/objects/file.pdf/',
    'double slash' => 'owners//1/objects/file.pdf',
    'parent traversal' => 'owners/1/../2/objects/file.pdf',
    'backslash' => 'owners/1/objects/file\\name.pdf',
    'null byte' => "owners/1/objects/file\x00.pdf",
    'hidden segment' => '.hidden',
    'query string' => 'owners/1/objects/file.pdf?signature=value',
    'space' => 'owners/1/objects/file name.pdf',
    'too long' => str_repeat('a', PrivateObjectStorage::MAX_STORAGE_KEY_LENGTH + 1),
]);

test('accepts a storage key at the maximum length boundary', function () {
    $key = str_repeat('a', PrivateObjectStorage::MAX_STORAGE_KEY_LENGTH);

    expect(PrivateObjectStorage::isValidStorageKey($key))->toBeTrue();
    expect(PrivateObjectStorage::isValidStorageKey($key.'a'))->toBeFalse();
});

test('denies metadata, delete, and temporary url access to other accounts', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $owner = User::factory()->create();
    $other = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);

    $metadata = $storage->store(
        $owner,
        uploadedStorageFile('document.pdf', storagePdfContent(), 'application/pdf'),
    );

    $key = $metadata['key'];

    expect(Gate::forUser($owner)->allows(PrivateObjectPolicy::ACCESS_ABILITY, $key))->toBeTrue();
    expect(Gate::forUser($other)->allows(PrivateObjectPolicy::ACCESS_ABILITY, $key))->toBeFalse();
    expect(fn () => $storage->metadata($other, $key))->toThrow(AuthorizationException::class);
    expect(fn () => $storage->delete($other, $key))->toThrow(AuthorizationException::class);
    expect(fn () => $storage->temporaryUrl($other, $key))->toThrow(AuthorizationException::class);
    expect(Storage::disk(PrivateObjectStorage::DISK)->exists($key))->toBeTrue();
    expect($storage->metadata($owner, $key)['key'])->toBe($key);

    $otherMetadata = $storage->store(
        $other,
        uploadedStorageFile('document.pdf', storagePdfContent(), 'application/pdf'),
    );

    expect($otherMetadata['key'])->toStartWith("owners/{$other->id}/objects/");
    expect(fn () => $storage->metadata($owner, $otherMetadata['key']))
        ->toThrow(AuthorizationException::class);
});

test('denies safe keys outside an owner namespace', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);

    expect(PrivateObjectStorage::isValidStorageKey('objects/shared.pdf'))->toBeTrue();
    expect(fn () => $storage->metadata($user, 'objects/shared.pdf'))
        ->toThrow(AuthorizationException::class);
});

test('issues authorized temporary urls within lifetime boundaries', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);

    $metadata = $storage->store(
        $user,
        uploadedStorageFile('photo.png', storagePngContent(), 'image/png'),
    );

    $key = $metadata['key'];
    $now = Carbon::parse('2026-05-01 10:00:00');
    $this->travelTo($now);

    $defaultUrl = $storage->temporaryUrl($user, $key);

    expect($defaultUrl)
        ->toContain($key)
        ->toContain('expiration='.$now->copy()->addSeconds(PrivateObjectStorage::DEFAULT_TEMPORARY_URL_TTL_SECONDS)->getTimestamp());

    $minimumUrl = $storage->temporaryUrl($user, $key, PrivateObjectStorage::MIN_TEMPORARY_URL_TTL_SECONDS);
    $maximumUrl = $storage->temporaryUrl($user, $key, PrivateObjectStorage::MAX_TEMPORARY_URL_TTL_SECONDS);

    expect($minimumUrl)->toContain('expiration='.$now->copy()->addSeconds(1)->getTimestamp());
    expect($maximumUrl)->toContain('expiration='.$now->copy()->addSeconds(3600)->getTimestamp());

    foreach ([0, -1, PrivateObjectStorage::MAX_TEMPORARY_URL_TTL_SECONDS + 1] as $invalidTtl) {
        expect(fn () => $storage->temporaryUrl($user, $key, $invalidTtl))
            ->toThrow(InvalidArgumentException::class, 'The temporary file URL lifetime is not allowed.');
    }
});

test('handles missing objects idempotently for deletes and safely for metadata and urls', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);
    $key = "owners/{$user->id}/objects/".Str::uuid().'.pdf';

    $storage->delete($user, $key);
    $storage->delete($user, $key);

    expect(Storage::disk(PrivateObjectStorage::DISK)->exists($key))->toBeFalse();
    expect(fn () => $storage->metadata($user, $key))
        ->toThrow(PrivateStorageException::class, 'The private file metadata could not be retrieved.');
    expect(fn () => $storage->temporaryUrl($user, $key))
        ->toThrow(PrivateStorageException::class, 'The temporary file URL could not be generated.');
});

test('handles repeated uploads and deletes without overwriting objects', function () {
    Storage::fake(PrivateObjectStorage::DISK, ['throw' => true]);

    $user = User::factory()->create();
    $storage = app(PrivateObjectStorage::class);
    $content = storagePdfContent('duplicate upload');

    $first = $storage->store(
        $user,
        uploadedStorageFile('document.pdf', $content, 'application/pdf'),
    );
    $second = $storage->store(
        $user,
        uploadedStorageFile('document.pdf', $content, 'application/pdf'),
    );

    expect($first['key'])->not->toBe($second['key']);
    expect(Storage::disk(PrivateObjectStorage::DISK)->allFiles())->toHaveCount(2);
    expect(Storage::disk(PrivateObjectStorage::DISK)->get($first['key']))->toBe($content);
    expect(Storage::disk(PrivateObjectStorage::DISK)->get($second['key']))->toBe($content);

    $storage->delete($user, $first['key']);
    $storage->delete($user, $first['key']);

    expect(Storage::disk(PrivateObjectStorage::DISK)->exists($first['key']))->toBeFalse();
    expect($storage->metadata($user, $second['key'])['size'])->toBe(strlen($content));
});

test('sanitizes storage provider failures without leaking details', function () {
    $user = User::factory()->create();
    $file = uploadedStorageFile('document.pdf', storagePdfContent(), 'application/pdf');

    $disk = Mockery::mock(FilesystemAdapter::class);
    $disk->shouldReceive('put')->once()->andThrow(new RuntimeException('provider-secret-detail'));
    $factory = Mockery::mock(FilesystemFactory::class);
    $factory->shouldReceive('disk')->once()->with(PrivateObjectStorage::DISK)->andReturn($disk);

    $storage = new PrivateObjectStorage($factory, app(GateContract::class));
    $exception = null;

    try {
        $storage->store($user, $file);
    } catch (PrivateStorageException $caught) {
        $exception = $caught;
    }

    expect($exception)->toBeInstanceOf(PrivateStorageException::class);
    expect($exception?->getMessage())->toBe('The private file could not be stored.');
    expect($exception?->getMessage())->not->toContain('provider-secret-detail');
    expect($exception?->getPrevious())->toBeNull();
});

test('sanitizes metadata, delete, and temporary url provider failures', function () {
    $user = User::factory()->create();
    $key = "owners/{$user->id}/objects/".Str::uuid().'.pdf';

    $metadataDisk = Mockery::mock(FilesystemAdapter::class);
    $metadataDisk->shouldReceive('exists')->once()->andReturn(true);
    $metadataDisk->shouldReceive('mimeType')->once()->andThrow(new RuntimeException('provider-secret-detail'));
    $metadataFactory = Mockery::mock(FilesystemFactory::class);
    $metadataFactory->shouldReceive('disk')->once()->andReturn($metadataDisk);

    expect(fn () => (new PrivateObjectStorage($metadataFactory, app(GateContract::class)))->metadata($user, $key))
        ->toThrow(PrivateStorageException::class, 'The private file metadata could not be retrieved.');

    $deleteDisk = Mockery::mock(FilesystemAdapter::class);
    $deleteDisk->shouldReceive('exists')->once()->andReturn(true);
    $deleteDisk->shouldReceive('delete')->once()->andThrow(new RuntimeException('provider-secret-detail'));
    $deleteFactory = Mockery::mock(FilesystemFactory::class);
    $deleteFactory->shouldReceive('disk')->once()->andReturn($deleteDisk);

    expect(fn () => (new PrivateObjectStorage($deleteFactory, app(GateContract::class)))->delete($user, $key))
        ->toThrow(PrivateStorageException::class, 'The private file could not be deleted.');

    $urlDisk = Mockery::mock(FilesystemAdapter::class);
    $urlDisk->shouldReceive('exists')->once()->andReturn(true);
    $urlDisk->shouldReceive('temporaryUrl')->once()->andThrow(new RuntimeException('provider-secret-detail'));
    $urlFactory = Mockery::mock(FilesystemFactory::class);
    $urlFactory->shouldReceive('disk')->once()->andReturn($urlDisk);

    expect(fn () => (new PrivateObjectStorage($urlFactory, app(GateContract::class)))->temporaryUrl($user, $key))
        ->toThrow(PrivateStorageException::class, 'The temporary file URL could not be generated.');
});

test('keeps private storage generic without attachments, payment proofs, public urls, or http routes', function () {
    $storageClasses = collect(File::files(app_path('Storage')))
        ->map(fn ($file) => $file->getFilenameWithoutExtension())
        ->sort()
        ->values()
        ->all();

    expect($storageClasses)->toBe(['PrivateObjectStorage']);
    expect(method_exists(PrivateObjectStorage::class, 'url'))->toBeFalse();
    expect(config('filesystems.disks.s3'))->not->toHaveKey('url');

    expect(Schema::hasTable('attachments'))->toBeFalse();
    expect(Schema::hasTable('files'))->toBeFalse();
    expect(Schema::hasTable('payment_proofs'))->toBeFalse();
    expect(Schema::hasTable('projects'))->toBeFalse();

    expect(Route::has('storage.'.PrivateObjectStorage::DISK))->toBeFalse();

    $storageRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => preg_match(
            '#(^|/)(storage|files|uploads|attachments|payment-proofs?)(/|$)#i',
            $route->uri(),
        ) === 1)
        ->reject(fn ($route) => in_array($route->getName(), ['storage.local', 'storage.local.upload'], true));

    expect($storageRoutes)->toBeEmpty();

    $this->get('/storage/private-object.pdf')->assertForbidden();
    $this->get('/files/download')->assertNotFound();
    $this->get('/payment-proofs/download')->assertNotFound();
});

function uploadedStorageFile(
    string $name,
    string $content,
    string $clientMime = 'application/octet-stream',
    int $error = UPLOAD_ERR_OK,
): UploadedFile {
    $path = tempnam(sys_get_temp_dir(), 'quotveir-storage-test-');
    file_put_contents($path, $content);

    return new UploadedFile($path, $name, $clientMime, $error, true);
}

function storagePdfContent(string $text = 'private storage verification'): string
{
    return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% {$text}\ntrailer\n<< /Root 1 0 R >>\n%%EOF";
}

function storagePngContent(): string
{
    return base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4ZkAAAAASUVORK5CYII=');
}
