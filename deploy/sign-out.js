// Browser side. Signing out also removes the cookie used for file links.
const removeItem = Storage.prototype.removeItem;
const originalFetch = window.fetch.bind(window);

Storage.prototype.removeItem = function (key) {
  const signedIn = key === 'mumkin_token' && this.getItem(key) !== null;
  removeItem.call(this, key);
  if (signedIn) originalFetch('/api/_deploy/sign-out', { method: 'POST', keepalive: true }).catch(() => {});
};
