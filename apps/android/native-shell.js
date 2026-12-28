// The contract of the web app's core/platform/native-shell.ts, set before Angular starts.
// Capacitor injects its bridge first: the token goes to the Android Keystore through it.
(function () {
  // Rewritten by "castor android:build" for each build: keep it on one line.
  var config = { apiOrigin: 'https://rubiks.home.tabularium.fr:8443', version: '0.0.0', versionCode: 0, updates: false };
  var bridge = window.Capacitor;
  var call = function (plugin, method, options) {
    return bridge.nativePromise(plugin, method, options);
  };
  var downloads = config.apiOrigin + '/downloads/android/';
  var listeners = [];
  var ready = null;

  // A newer APK on the site is downloaded at once: installing it then takes the user's tap.
  var fetchUpdate = function () {
    return fetch(downloads + 'manifest.json', { cache: 'no-store' })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (manifest) {
        if (!manifest || !manifest.files || !(manifest.versionCode > config.versionCode)) {
          return;
        }

        return call('Filesystem', 'getUri', { directory: 'CACHE', path: 'update.apk' })
          .then(function (target) {
            return call('FileTransfer', 'downloadFile', {
              url: downloads + manifest.files.apk,
              path: target.uri,
            });
          })
          .then(function (file) {
            ready = { version: manifest.version, path: file.path };
            listeners.forEach(function (listener) {
              listener(ready.version);
            });
          });
      })
      // Offline, or nothing published yet: the next start tries again.
      .catch(function () {});
  };

  window.nativeShell = {
    platform: 'android',
    apiOrigin: config.apiOrigin,
    version: config.version,
    readToken: function () {
      return call('SecureStoragePlugin', 'get', { key: 'token' }).then(
        function (result) {
          return result.value || null;
        },
        // The plugin rejects a missing key.
        function () {
          return null;
        },
      );
    },
    saveToken: function (token) {
      var saved =
        token === null
          ? call('SecureStoragePlugin', 'remove', { key: 'token' })
          : call('SecureStoragePlugin', 'set', { key: 'token', value: token });

      return saved.then(
        function () {},
        function () {},
      );
    },
    updates: config.updates
      ? {
          onReady: function (listener) {
            listeners.push(listener);
            if (ready) {
              listener(ready.version);
            }
          },
          install: function () {
            return call('FileOpener', 'openFile', {
              path: ready.path,
              mimeType: 'application/vnd.android.package-archive',
            });
          },
        }
      : undefined,
  };

  if (config.updates) {
    window.setTimeout(fetchUpdate, 3000);
  }

  // Last, so a missing plugin cannot cost the token. Alone, the plugin stays put on the first page.
  bridge.Plugins.App.addListener('backButton', function (event) {
    if (event.canGoBack) {
      window.history.back();
    } else {
      bridge.Plugins.App.minimizeApp();
    }
  });
})();
