import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigation from './src/navigation';
import KeyboardToolbar from './src/components/KeyboardToolbar';

function App() {
  return (
    <SafeAreaProvider>
      <AppNavigation />
      <KeyboardToolbar />
    </SafeAreaProvider>
  );
}

export default App;
