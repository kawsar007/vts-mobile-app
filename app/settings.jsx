import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Settings = () => {
    // Same approach as profile.jsx: suppress whatever header the enclosing
    // (dashboard) navigator would otherwise show for this route, and pad
    // for the real device insets (status bar on top, gesture/nav area on
    // bottom) instead of fixed numbers. This is a minimal safe-area fix
    // only — no redesign, same two lines of content as before.
    const insets = useSafeAreaInsets();

    return (
        <View
            style={[
                styles.container,
                { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
            ]}>
            <Stack.Screen options={{ headerShown: false }} />
            <Text style={styles.title}>Settings</Text>
            <Text style={styles.text}>Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quod.</Text>
        </View>
    )
}

export default Settings;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
        paddingHorizontal: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#0f172a',
        marginBottom: 8,
    },
    text: {
        fontSize: 14,
        color: '#475569',
        lineHeight: 20,
    },
});