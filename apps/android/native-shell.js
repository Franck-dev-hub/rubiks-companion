// The contract of the web app's core/platform/native-shell.ts, set before Angular starts.
// Capacitor injects its bridge first: the token goes to the Android Keystore through it.
(function () {
  // Rewritten by "castor android:build" for each build: keep it on one line.
  var config = { apiOrigin: 'https://rubiks.home.tabularium.fr:8443', version: '0.0.0', versionCode: 0, scheme: '', updates: false };
  var bridge = window.Capacitor;
  var call = function (plugin, method, options) {
    return bridge.nativePromise(plugin, method, options);
  };
  var downloads = config.apiOrigin + '/downloads/android/';
  var readSecret = function (key) {
    return call('SecureStoragePlugin', 'get', { key: key }).then(
      function (result) {
        return result.value || null;
      },
      // The plugin rejects a missing key.
      function () {
        return null;
      },
    );
  };
  var saveSecret = function (key, value) {
    var saved =
      value === null
        ? call('SecureStoragePlugin', 'remove', { key: key })
        : call('SecureStoragePlugin', 'set', { key: key, value: value });

    return saved.then(
      function () {},
      function () {},
    );
  };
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
      return readSecret('token');
    },
    saveToken: function (token) {
      return saveSecret('token', token);
    },
    // The entry login of the preprod, a second key beside the token.
    readEntry: function () {
      return readSecret('entry');
    },
    saveEntry: function (entry) {
      return saveSecret('entry', entry);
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

  // Kept until the web app listens: Android may have closed the app meanwhile.
  var returned = null;
  var onReturn = null;
  var giveBack = function (event) {
    if (!event || !event.url || event.url.indexOf(config.scheme + '://external-login') !== 0) {
      return;
    }
    if (event.url === returned) {
      return;
    }
    returned = event.url;
    if (onReturn) {
      onReturn(returned);
    }
  };
  window.nativeShell.externalLogin = {
    returnUri: function () {
      return Promise.resolve(config.scheme + '://external-login');
    },
    open: function (url) {
      // Capacitor opens any address but its own in the system browser.
      window.location.assign(url);

      return Promise.resolve();
    },
    onReturn: function (listener) {
      onReturn = listener;
      if (returned) {
        listener(returned);
      }
    },
  };

  if (config.updates) {
    window.setTimeout(fetchUpdate, 3000);
  }

  bridge.Plugins.App.addListener('appUrlOpen', giveBack);
  call('App', 'getLaunchUrl', {}).then(giveBack, function () {});

  // Last, so a missing plugin cannot cost the token. Alone, the plugin stays put on the first page.
  bridge.Plugins.App.addListener('backButton', function (event) {
    if (event.canGoBack) {
      window.history.back();
    } else {
      bridge.Plugins.App.minimizeApp();
    }
  });
})();
