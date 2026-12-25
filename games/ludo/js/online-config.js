/**
 * ONLINE MULTIPLAYER SETUP  (Play Online + Play With Friends)
 * ----------------------------------------------------------
 * Real-time play needs a backend. This game uses Firebase Realtime Database (free "Spark" plan is plenty).
 *
 *   1. https://console.firebase.google.com  ->  Add project.
 *   2. Build -> Authentication -> Sign-in method -> enable "Anonymous".
 *   3. Build -> Realtime Database -> Create database (any region).
 *   4. Realtime Database -> Rules -> paste the contents of firebase.rules.json (same folder) -> Publish.
 *   5. Project settings -> General -> "Your apps" -> add a Web app -> copy its config values below.
 *   6. Authentication -> Settings -> Authorized domains -> add the domain you deploy Moply Games on
 *      (e.g. your-site.pages.dev). localhost is already allowed for testing.
 *
 * Until these values are filled in, the online buttons show a clear "not set up" message.
 * Nothing is simulated: no fake players, no pretend rooms.
 */
window.LUDO_ONLINE_CONFIG = {
  firebase: {
    apiKey: '',
    authDomain: '',
    databaseURL: '',      // e.g. https://your-project-default-rtdb.firebaseio.com
    projectId: '',
    appId: ''
  }
};
