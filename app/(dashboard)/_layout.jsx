// app/(dashboard)/layout.js
import { useEffect, useState } from "react";
import { Alert, Animated, AppState, Dimensions, StatusBar, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import UserOnly from "../../components/auth/UserOnly";
import { NotificationDrawer } from "../../components/layout/NotificationDrawer";
import { SideNavigationDrawer } from "../../components/layout/SideNavDrawer";
// import { TabBar } from "../../components/layout/TabBar";
// import { TopBar } from "../../components/layout/TopBar";
import { useNotifications } from "../../hooks/useNotification";
import { useUser } from "../../hooks/useUser";
import { TabBar } from "./_components/TabBar";
import { TopBar } from "./_components/TopBar";
import GoogleMap from "./map";

const { width } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.75;

export default function DashboardLayout() {
  const { logout, user, validateToken, getAuthToken } = useUser();
  const [authToken, setAuthToken] = useState(null);

  const {
    notifications,
    counts,
    loading,
    loadingAction,
    fetchNotifications,
    markAsSeen,
    markAllAsSeen,
  } = useNotifications(authToken);

  //   useEffect(() => {
  // logout()
  //   }, []);

  const [activeTab, setActiveTab] = useState("map");
  const [showVehicles, setShowVehicles] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyData, setHistoryData] = useState([]);

  // Drawer states
  const [showSideNav, setShowSideNav] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sideNavAnim] = useState(new Animated.Value(-DRAWER_WIDTH));
  const [notifAnim] = useState(new Animated.Value(width));

  useEffect(() => {
    async function loadToken() {
      const token = await getAuthToken();
      setAuthToken(token);
    }

    loadToken();
  }, []);

  // Token validation on app state change (when app comes to foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        // App came to foreground - validate token
        validateToken(true).then((isValid) => {
          if (isValid === false) {
            console.log("Session expired - redirecting to login");
          }
        });
      }
    });

    return () => subscription.remove();
  }, [validateToken]);

  // Side Navigation Animation
  useEffect(() => {
    Animated.timing(sideNavAnim, {
      toValue: showSideNav ? 0 : -DRAWER_WIDTH,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showSideNav]);

  // Notification Drawer Animation
  useEffect(() => {
    Animated.timing(notifAnim, {
      toValue: showNotifications ? 0 : width,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showNotifications]);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: logout },
    ]);
  };

  const toggleSideNav = () => setShowSideNav(!showSideNav);
  const toggleNotifications = () => setShowNotifications(!showNotifications);

  // Same branching the inline TabButtons used to carry individually, now
  // centralized since TabBar just reports which tab key was pressed.
  const handleTabPress = (key) => {
    if (key === "map") {
      setShowVehicles(false);
      setShowHistory(false);
      setActiveTab("map");
    } else if (key === "history") {
      setShowHistory(true);
      setActiveTab("history");
    } else if (key === "vehicles") {
      setShowVehicles(true);
      setActiveTab("vehicles");
    }
  };

  return (
    <UserOnly>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle='dark-content' />

        {/* Top Bar */}
        <TopBar
          logoSource={require("../../assets/img/logo.png")}
          unseenCount={counts.unseen}
          onMenuPress={toggleSideNav}
          onNotificationsPress={toggleNotifications}
        />

        {/* MAP + MODALS */}
        <GoogleMap
          showVehicles={showVehicles}
          onCloseVehicles={() => {
            setShowVehicles(false);
            setActiveTab("map");
          }}
          showHistory={showHistory}
          onCloseHistory={() => {
            setShowHistory(false);
            setActiveTab("map");
          }}
          historyData={historyData}
          setHistoryData={setHistoryData}
        />

        {/* Bottom Tab Bar */}
        <TabBar activeTab={activeTab} onTabPress={handleTabPress} />

        {/* Side Navigation Drawer */}
        <SideNavigationDrawer
          visible={showSideNav}
          onClose={() => setShowSideNav(false)}
          animValue={sideNavAnim}
          user={user}
          onLogout={handleLogout}
        />

        {/* Notification Drawer */}
        <NotificationDrawer
          visible={showNotifications}
          onClose={() => setShowNotifications(false)}
          animValue={notifAnim}
          authToken={authToken}
          notifications={notifications}
          counts={counts}
          loading={loading}
          loadingAction={loadingAction}
          fetchNotifications={fetchNotifications}
          markAsSeen={markAsSeen}
          markAllAsSeen={markAllAsSeen}
        />
      </SafeAreaView>
    </UserOnly>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
});