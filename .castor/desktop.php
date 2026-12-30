<?php

declare(strict_types=1);

namespace desktop;

use Castor\Attribute\AsOption;
use Castor\Attribute\AsTask;

use function Castor\context;
use function Castor\io;
use function Castor\run;

#[AsTask(name: 'build', description: 'Build the desktop installers in apps/desktop/release: Linux, then Windows')]
function build(
    #[AsOption(description: 'Linux only: skips the Windows installer, which needs Wine')]
    bool $linux = false,
    #[AsOption(name: 'app-version', description: 'Version, such as 1.2.0, or 1.2.0-rc.1 for the preprod app')]
    string $appVersion = '0.0.0',
): void {
    package($linux ? ['--linux'] : ['--linux', '--win'], $appVersion);
    io()->success('Installers written to apps/desktop/release/, served at /downloads/desktop/.');
}

#[AsTask(name: 'dev', description: 'Build the desktop app and open it against the dev stack')]
function dev(): void
{
    package(['--linux', '--dir'], '0.0.0');
    $env = \dotenv();
    io()->note('The app calls http://'.$env['PROJECT_DOMAIN'].': "castor docker:up" must be running.');
    run([\root().'/apps/desktop/release/linux-unpacked/rubiks-companion'], context: context()->withEnvironment(['TABULA_API_ORIGIN' => 'http://'.$env['PROJECT_DOMAIN']]));
}

/**
 * @param list<string> $flags those of apps/desktop/package.mjs
 */
function package(array $flags, string $version): void
{
    $desktop = \root().'/apps/desktop';
    io()->section('Web build');
    \exec_in(\App::Frontend, ['pnpm', 'build']);
    run(['rm', '-rf', $desktop.'/web']);
    run(['cp', '-r', \App::Frontend->directory().'/dist/frontend/browser', $desktop.'/web']);

    io()->section('Electron');
    $env = \dotenv();
    run([
        'docker', 'run', '--rm',
        '--user', posix_getuid().':'.posix_getgid(),
        // The image runs as root by default: a writable home for pnpm, Electron's cache and Wine.
        '-e', 'HOME=/project/.cache',
        '-e', 'COREPACK_HOME=/project/.cache/corepack',
        '-e', 'ELECTRON_CACHE=/project/.cache/electron',
        '-e', 'ELECTRON_BUILDER_CACHE=/project/.cache/electron-builder',
        '-e', 'COREPACK_ENABLE_DOWNLOAD_PROMPT=0',
        '-v', $desktop.':/project', '-w', '/project',
        'electronuserland/builder:'.$env['ELECTRON_BUILDER_VERSION'],
        // electron-builder calls pnpm itself: the image's own pnpm cannot read a recent lockfile.
        'sh', '-c', 'mkdir -p .cache/bin && corepack enable --install-directory .cache/bin && export PATH="$PWD/.cache/bin:$PATH"'
            .' && pnpm install && pnpm build && node package.mjs '.escapeshellarg($version).' '.implode(' ', $flags)
            .' && node manifest.mjs release',
    ]);
}
