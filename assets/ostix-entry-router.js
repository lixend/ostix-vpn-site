(() => {
  // Launch data stays in the fragment. Never forward a root query string.
  const hash = location.hash;
  const launch = new URLSearchParams(hash.slice(1));
  const embedded = launch.has('tgWebAppData') ||
    (launch.has('tgWebAppPlatform') && launch.has('tgWebAppVersion')) ||
    typeof window.TelegramWebviewProxy?.postEvent === 'function';
  const explicitMiniRoute = hash === '#profile' || hash === '#setup';
  if (embedded || explicitMiniRoute) {
    location.replace('/mini-app/' + hash);
    return;
  }
  const webRoutes = new Set(['#home', '#plans', '#account', '#devices', '#support']);
  location.replace('/web/' + (webRoutes.has(hash) ? hash : ''));
})();
