/* Loads the real Firebase SDK when configured, otherwise the offline demo mock. Runs synchronously so later scripts can use `firebase`. */
(function () {
  var v = '10.14.1', base = 'https://www.gstatic.com/firebasejs/' + v + '/';
  var list = window.PURRLY_FIREBASE
    ? [base + 'firebase-app-compat.js', base + 'firebase-auth-compat.js', base + 'firebase-firestore-compat.js']
    : ['js/mock-firebase.js'];
  list.forEach(function (src) { document.write('<script src="' + src + '"><\/script>'); });
})();
