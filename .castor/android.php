<?php

declare(strict_types=1);

namespace android;

use Castor\Attribute\AsOption;
use Castor\Attribute\AsTask;

use function Castor\io;
use function Castor\run;

#[AsTask(name: 'build', description: 'Build the Android app in apps/android/release: the APK to download, and the Play Store AAB once signed')]
function build(
    #[AsOption(name: 'app-version', description: 'Version name, such as 1.2.0, or 1.2.0-rc.1 for the preprod app: it also sets the version code')]
    string $appVersion = '0.0.0',
): void {
    $signing = signing();
    $rc = str_contains($appVersion, '-rc.');
    $flavours = ['direct' => null === $signing ? ['assembleDebug'] : ['assembleRelease', ...$signing]];
    // The Play Store never gets an rc.
    if (null !== $signing && !$rc) {
        $flavours['store'] = ['bundleRelease', ...$signing];
    }
    package($rc ? 'https://rubiks-preprod.tabularium.fr' : 'https://rubiks.home.tabularium.fr:8443', $appVersion, $flavours);
    io()->success(null === $signing ? 'Debug APK written to apps/android/release/: set ANDROID_KEYSTORE to sign a release.' : 'Signed build written to apps/android/release/.');
}

#[AsTask(name: 'dev', description: 'Build a debug APK against the dev stack and install it on the connected device or emulator')]
function dev(
    #[AsOption(name: 'app-version', description: 'Version name: a higher one at /downloads/android/ updates the installed app')]
    string $appVersion = '0.0.0',
): void {
    $port = \dotenv()['HTTP_PORT'];
    package('http://localhost:'.$port, $appVersion, ['direct' => ['assembleDebug']]);
    // The device's localhost then reaches the host's: an emulator and a phone on USB alike.
    run(['adb', 'reverse', 'tcp:'.$port, 'tcp:'.$port]);
    run(['adb', 'install', '-r', \root().'/apps/android/release/rubiks-companion.apk']);
    io()->success(\sprintf('Installed: open "%s" on the device, with "castor docker:up" running.', "Rubik's Companion"));
}

/**
 * The release keystore, from the environment: it never sits in the repository.
 * Its passwords stay in variables read inside the container, never on a printed command line.
 *
 * @return list<string>|null
 */
function signing(): ?array
{
    $keystore = getenv('ANDROID_KEYSTORE');
    if (false === $keystore || '' === $keystore) {
        return null;
    }

    return [
        '-Pandroid.injected.signing.store.file=/keystore.jks',
        '-Pandroid.injected.signing.store.password="$ANDROID_KEYSTORE_PASSWORD"',
        '-Pandroid.injected.signing.key.alias="$ANDROID_KEY_ALIAS"',
        '-Pandroid.injected.signing.key.password="$ANDROID_KEY_PASSWORD"',
    ];
}

/**
 * The direct build updates itself from /downloads/android/: Google Play refuses an app that does.
 *
 * @param array<'direct'|'store', list<string>> $flavours the Gradle tasks of each build
 */
function package(string $apiOrigin, string $version, array $flavours): void
{
    $android = \root().'/apps/android';
    io()->section('Web build');
    \exec_in(\App::Frontend, ['pnpm', 'build']);
    run(['rm', '-rf', $android.'/web', $android.'/release']);
    run(['cp', '-r', \App::Frontend->directory().'/dist/frontend/browser', $android.'/web']);
    $index = $android.'/web/index.html';
    // Absolute: the script runs before <base>, and /fr/native-shell.js would answer index.html.
    file_put_contents($index, str_replace('<head>', '<head><script src="/native-shell.js"></script>', (string) file_get_contents($index)));
    shell_config($android.'/web', $apiOrigin, $version, false);

    io()->section('Capacitor');
    $env = \dotenv();
    run([
        'docker', 'run', '--rm', ...container_user($android), '-e', 'TABULA_API_ORIGIN='.$apiOrigin, '-e', 'APP_VERSION='.$version,
        '-v', $android.':/project', '-w', '/project', 'node:'.$env['NODEJS_VERSION'],
        'sh', '-c', 'npm install --prefix .cache/pnpm pnpm@'.$env['PNPM_VERSION'].' && export PATH="$PWD/.cache/pnpm/node_modules/.bin:$PATH"'
            .' && pnpm install && rm -rf android && pnpm exec cap add android'
            .' && pnpm exec capacitor-assets generate --android --iconBackgroundColor "#2361d1"',
    ]);
    $gradleFile = $android.'/android/app/build.gradle';
    file_put_contents($gradleFile, preg_replace(
        ['/versionCode \d+/', '/versionName "[^"]*"/'],
        ['versionCode '.version_code($version), 'versionName "'.$version.'"'],
        (string) file_get_contents($gradleFile),
    ));

    run(['mkdir', '-p', $android.'/release']);
    foreach ($flavours as $flavour => $tasks) {
        io()->section('Gradle: '.$flavour.' build');
        $direct = 'direct' === $flavour;
        shell_config($android.'/android/app/src/main/assets/public', $apiOrigin, $version, $direct);
        return_filter($android.'/android/app/src/main/AndroidManifest.xml', return_scheme($version));
        install_permission($android.'/android/app/src/main/AndroidManifest.xml', $direct);
        gradle($android, $tasks);
        $output = $direct ? ['apk', 'rubiks-companion.apk'] : ['aab', 'rubiks-companion.aab'];
        run(['sh', '-c', \sprintf('cp "$(find android/app/build/outputs -name "*.%s" | head -n 1)" release/%s', ...$output)], context: \Castor\context()->withWorkingDirectory($android));
    }
    file_put_contents($android.'/release/manifest.json', json_encode([
        'version' => $version,
        'versionCode' => version_code($version),
        'files' => ['apk' => 'rubiks-companion.apk'],
    ], \JSON_PRETTY_PRINT | \JSON_UNESCAPED_SLASHES)."\n");
}

// native-shell.js reads its settings from its first line, written here for each build.
function shell_config(string $folder, string $apiOrigin, string $version, bool $updates): void
{
    $script = \root().'/apps/android/native-shell.js';
    $config = json_encode(['apiOrigin' => $apiOrigin, 'version' => $version, 'versionCode' => version_code($version), 'scheme' => return_scheme($version), 'updates' => $updates], \JSON_UNESCAPED_SLASHES);
    file_put_contents($folder.'/native-shell.js', preg_replace('/^  var config = .*;$/m', '  var config = '.$config.';', (string) file_get_contents($script), 1));
}

// Not the app ID: a URL scheme may hold no underscore.
function return_scheme(string $version): string
{
    return 'fr.tabularium.rubiks-companion'.(str_contains($version, '-rc.') ? '.preprod' : '');
}

// Lets the browser come back to the app after an external login.
function return_filter(string $manifest, string $scheme): void
{
    $filter = <<<XML
                <intent-filter>
                    <action android:name="android.intent.action.VIEW" />
                    <category android:name="android.intent.category.DEFAULT" />
                    <category android:name="android.intent.category.BROWSABLE" />
                    <data android:scheme="{$scheme}" android:host="external-login" />
                </intent-filter>

        XML;
    $xml = (string) file_get_contents($manifest);
    if (!str_contains($xml, $filter)) {
        file_put_contents($manifest, preg_replace('#^ *</activity>#m', $filter.'$0', $xml, 1));
    }
}

// Only the direct build may install its own updates.
function install_permission(string $manifest, bool $granted): void
{
    $line = '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />'."\n";
    $xml = str_replace($line, '', (string) file_get_contents($manifest));
    file_put_contents($manifest, $granted ? str_replace('</manifest>', $line.'</manifest>', $xml) : $xml);
}

/**
 * @param list<string> $tasks
 */
function gradle(string $android, array $tasks): void
{
    $env = \dotenv();
    $keystore = getenv('ANDROID_KEYSTORE');
    run([
        'docker', 'run', '--rm', ...container_user($android), '-e', 'GRADLE_USER_HOME=/project/.cache/gradle',
        '-e', 'ANDROID_USER_HOME=/project/.cache/android',
        ...(false !== $keystore && '' !== $keystore ? [
            '-v', $keystore.':/keystore.jks:ro',
            '-e', 'ANDROID_KEYSTORE_PASSWORD', '-e', 'ANDROID_KEY_ALIAS', '-e', 'ANDROID_KEY_PASSWORD',
        ] : []),
        '-v', $android.':/project', '-w', '/project/android',
        'ghcr.io/cirruslabs/android-sdk:'.$env['ANDROID_SDK_VERSION'],
        // The image's SDK is read-only: a copy in the cache lets Gradle add the platform Capacitor targets.
        'sh', '-c', '[ -d /project/.cache/sdk ] || cp -r "$ANDROID_HOME" /project/.cache/sdk;'
            .' export ANDROID_HOME=/project/.cache/sdk ANDROID_SDK_ROOT=/project/.cache/sdk;'
            .' ./gradlew --no-daemon '.implode(' ', $tasks),
    ]);
}

/**
 * @return list<string>
 */
function container_user(string $android): array
{
    // Capacitor looks its user up in /etc/passwd: the images know uid 1000 only, and a CI runner has another.
    $passwd = $android.'/.cache/passwd';
    run(['mkdir', '-p', \dirname($passwd)]);
    file_put_contents($passwd, \sprintf("app:x:%d:%d::/project/.cache:/bin/sh\n", posix_getuid(), posix_getgid()));

    return ['--user', posix_getuid().':'.posix_getgid(), '-e', 'HOME=/project/.cache', '-v', $passwd.':/etc/passwd:ro'];
}

// 1.2.3 gives 10203, and 1.2.3-rc.4 gives 10203004 to the preprod's own app: each release must have
// a higher code than the one installed.
function version_code(string $version): int
{
    [$release, $rc] = explode('-rc.', $version) + [1 => null];
    [$major, $minor, $patch] = array_map(intval(...), explode('.', $release) + [0, 0, 0]);
    $code = $major * 10000 + $minor * 100 + $patch;

    return max(1, null === $rc ? $code : $code * 1000 + (int) $rc);
}
