(() => {
'use strict';
function route(){
 document.documentElement.toggleAttribute('data-si-card-home', /^\/(?:discover|home)?\/?$/.test(location.pathname));
}
window.navigation?.addEventListener('navigatesuccess',route);
window.addEventListener('popstate',route);
route();
})();
