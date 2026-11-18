// Placeholder for account settings, which haven't been designed yet.
// The app has no sign-in, so this only shows the sample user from mockData.
import { StyleSheet, Text, View } from "react-native";
import Mascot from "../../components/Mascot";
import ScreenHeader from "../../components/ScreenHeader";
import { user } from "../../data/mockData";
import { colors } from "../../theme";

export default function Account() {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Account" plain />
      <View style={styles.center}>
        <Mascot size={110} />
        <Text style={styles.title}>{user.name}</Text>
        <Text style={styles.note}>Account settings are coming soon.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.heading,
    marginTop: 12,
  },
  note: { fontSize: 16, color: colors.muted, textAlign: "center" },
});
