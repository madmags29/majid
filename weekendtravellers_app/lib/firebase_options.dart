// File generated from google-services.json for project wt-app-af9b7
// ignore_for_file: type=lint
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      throw UnsupportedError(
        'DefaultFirebaseOptions have not been configured for web - '
        'run flutterfire configure to add web options.',
      );
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyAqpBWTMeuCVlzAsg_8p1qHDYUn8UO9LFY',
    appId: '1:926978299259:android:abd6673318af18c05599de',
    messagingSenderId: '926978299259',
    projectId: 'wt-app-af9b7',
    storageBucket: 'wt-app-af9b7.firebasestorage.app',
  );
}
