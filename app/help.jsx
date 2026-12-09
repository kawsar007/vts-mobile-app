import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Help = () => {
    // Same minimal fix as settings.jsx: suppress the enclosing navigator's
    // default header for this route, and pad for the real device insets
    // instead of none at all. No redesign — same two lines of content.
    const insets = useSafeAreaInsets();

    return (
        <View
            style={[
                styles.container,
                { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
            ]}>
            <Stack.Screen options={{ headerShown: false }} />
            <Text style={styles.title}>Help</Text>
            <Text style={styles.text}>Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quod.</Text>
        </View>
    )
}

export default Help;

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