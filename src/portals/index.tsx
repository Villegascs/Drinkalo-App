import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PartnerGate } from '../components/PartnerGate';

export default function Portal() {
  return <SafeAreaProvider><PartnerGate>{null}</PartnerGate></SafeAreaProvider>;
}
