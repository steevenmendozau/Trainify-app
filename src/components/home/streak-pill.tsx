// Racha de días entrenados (Figma 210:285): píldora 68×42 con degradado oscuro→rojo, llama y número.
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { typography } from "@/theme/tokens";

/** onPress abre "Tu progreso" desde el Home */
export function StreakPill({
  days,
  onPress,
}: {
  days: number;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Racha de ${days} ${days === 1 ? "día" : "días"}. Ver tu progreso`}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <LinearGradient
        // linear-gradient(231deg, #181818 40.6%, #FF5649 341.7%): dentro de la píldora solo llega
        // a ~20 % del rojo, equivalente a #181818 → #462422
        colors={["#181818", "#462422"]}
        locations={[0.4, 1]}
        start={{ x: 0.9, y: 0 }}
        end={{ x: 0.1, y: 1 }}
        style={styles.pill}
      >
        <View style={styles.flameBox}>
          {/* El SVG incluye la sombra del ícono: 78×84 con la llama de 14×20 desplazada (32, 28) */}
          <Image
            source={require("@/assets/figma/icon-streak.svg")}
            style={styles.flame}
          />
        </View>
        <Text style={styles.count}>{days}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  pill: {
    height: 42,
    minWidth: 68.5,
    borderRadius: 30,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  flameBox: { width: 14, height: 20, overflow: "visible" },
  flame: { position: "absolute", left: -32, top: -28, width: 78, height: 84 },
  count: { ...typography.bodyMdBold, letterSpacing: -0.28, color: "#FFFFFF" },
});
