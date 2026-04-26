import { Redirect } from 'expo-router';
import { useUserStore } from '../src/store/userStore';

export default function Index() {
  const { onboardingDone, groupPickerDone, mode } = useUserStore();

  if (!onboardingDone) return <Redirect href="/onboarding" />;
  if (mode === 'student' && !groupPickerDone) return <Redirect href="/group-picker" />;
  return <Redirect href="/(tabs)" />;
}
