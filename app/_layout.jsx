import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet } from "react-native";
// import { SafeAreaProvider } from "react-native-safe-area-context";
import { initialWindowMetrics, SafeAreaProvider } from "react-native-safe-area-context";
import { Colors } from "../constants/Colors";
import { UserProvider } from "../contexts/UserContext";

const RootLayout = () => {
  const theme = Colors.light;

  return (
    // Wraps the ENTIRE app so react-native-safe-area-context's
    // useSafeAreaInsets() hook has an ancestor Provider to read from
    // anywhere in the tree (Profile, the side drawer, future screens).
    // Without this, that hook silently returns all-zero insets — it has
    // no native fallback the way the <SafeAreaView> component does,
    // which is why only hook-based screens were affected.
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <UserProvider>
        <StatusBar style='auto' />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: theme.navBackground },
            headerTintColor: theme.title,
          }}>
          <Stack.Screen name='(auth)' options={{ headerShown: false }} />
          <Stack.Screen name='(dashboard)' options={{ headerShown: false }} />
          {/* <Stack.Screen name='index' options={{ title: "Home" }} /> */}
          <Stack.Screen name='index' options={{ headerShown: false }} />
        </Stack>
      </UserProvider>
    </SafeAreaProvider>
  );
};

export default RootLayout;

const styles = StyleSheet.create({});

// import { Stack } from "expo-router";
// import { StatusBar } from "expo-status-bar";
// import { StyleSheet } from "react-native";
// import { Colors } from "../constants/Colors";
// import { UserProvider } from "../contexts/UserContext";

// const RootLayout = () => {
//   const theme = Colors.light;

//   return (
//     <UserProvider>
//       <StatusBar value='auto' />
//       <Stack
//         screenOptions={{
//           headerStyle: { backgroundColor: theme.navBackground },
//           headerTintColor: theme.title,
//         }}>
//         <Stack.Screen name='(auth)' options={{ headerShown: false }} />
//         <Stack.Screen name='(dashboard)' options={{ headerShown: false }} />
//         {/* <Stack.Screen name='index' options={{ title: "Home" }} /> */}
//         <Stack.Screen name='index' options={{ headerShown: false }} />
//       </Stack>
//     </UserProvider>
//   );
// };

// export default RootLayout;

// const styles = StyleSheet.create({});
