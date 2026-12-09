import { Stack } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVehicles } from "../hooks/useVehicles";

const About = () => {
  const {
    vehicles,
    loading,
    error,
    refresh,
    getNumberPlatesQuery,
    getNumberPlates,
    meta,
  } = useVehicles();

  // Hook is called unconditionally, before any of the early returns below,
  // so it's available to all three branches (loading / error / content).
  const insets = useSafeAreaInsets();

  console.log("Get Vehicles Number Plates:--->", getNumberPlates());

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text>Error: {error}</Text>
        <TouchableOpacity onPress={refresh}>
          <Text>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text>Total Vehicles: {meta?.total}</Text>
      <Text>User Role: {meta?.user_role}</Text>

      <FlatList
        data={vehicles}
        keyExtractor={(item) => item.id.toString()}
        onRefresh={refresh}
        refreshing={loading}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        renderItem={({ item }) => (
          <View style={{ padding: 16, borderBottomWidth: 1 }}>
            <Text style={{ fontWeight: "bold" }}>{item.number_plate}</Text>
            <Text>
              {item.model} - {item.vehicle_type}
            </Text>
            <Text>Driver: {item.driver_name}</Text>
            <Text>Owner: {item.owner_name}</Text>
            <Text>Status: {item.is_active ? "Active" : "Inactive"}</Text>
          </View>
        )}
      />
    </View>
  );
};

export default About;