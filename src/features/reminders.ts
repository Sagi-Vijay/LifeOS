import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
  }),
});

export async function testReminder() {
  await Notifications.setNotificationChannelAsync('lifeos-test', {
    name: 'Fictional reminders', importance: Notifications.AndroidImportance.DEFAULT,
  });
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Allow notifications in Android settings to run the test.');
  await Notifications.scheduleNotificationAsync({
    content: { title: 'LifeOS', body: 'Your fictional reminder is ready.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: 'lifeos-test' },
  });
  return 'A fictional reminder is scheduled for approximately five seconds.';
}
