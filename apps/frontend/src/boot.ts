// cubing.js starts its worker on the bundle that holds it, where there is no page: the app must not start there.
if (typeof document !== 'undefined') {
  void import('./main');
}
