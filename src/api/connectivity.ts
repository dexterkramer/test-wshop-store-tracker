import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { apiConfig } from '../config/env';

if (apiConfig.mode === 'remote') {
  // Wait for NetInfo's initial snapshot before starting the first remote query.
  onlineManager.setOnline(false);
  onlineManager.setEventListener(setOnline =>
    NetInfo.addEventListener(({ isConnected, isInternetReachable }) => {
      // Unknown reachability should allow an attempt unless the link is down.
      setOnline(isConnected !== false && isInternetReachable !== false);
    }),
  );
}
