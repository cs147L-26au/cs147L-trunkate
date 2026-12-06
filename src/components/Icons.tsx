// Small icons drawn with plain Views so the app needs no icon/SVG dependency.
// To use an icon library later, only this file needs to change.
import { StyleSheet, View } from "react-native";
import { colors } from "../theme";

type IconProps = { color?: string; size?: number };

export function ChevronLeft({ color = colors.primary, size = 12 }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderLeftWidth: 2.5,
        borderBottomWidth: 2.5,
        borderColor: color,
        borderRadius: 1,
        transform: [{ rotate: "45deg" }],
        marginLeft: size / 3,
      }}
    />
  );
}

export function Check({ color = "#FFFFFF", size = 14 }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size / 2,
        borderLeftWidth: 2,
        borderBottomWidth: 2,
        borderColor: color,
        transform: [{ rotate: "-45deg" }],
        marginTop: -size / 4,
      }}
    />
  );
}

export function Plus({ color = "#FFFFFF", size = 22 }: IconProps) {
  const bar = {
    position: "absolute" as const,
    backgroundColor: color,
    borderRadius: 2,
  };
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={[bar, { width: size, height: 2.5 }]} />
      <View style={[bar, { width: 2.5, height: size }]} />
    </View>
  );
}

export function Flame({ color = colors.lavenderDeep, size = 22 }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        borderRadius: size / 2,
        borderTopRightRadius: 0,
        transform: [{ rotate: "-45deg" }],
        marginTop: size / 4,
      }}
    />
  );
}

export function Clock({ color = colors.muted, size = 18 }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.8,
        borderColor: color,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: 1.8,
          height: size * 0.32,
          backgroundColor: color,
          marginTop: size * 0.15,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: size * 0.42,
          left: size / 2 - 1,
          width: size * 0.25,
          height: 1.8,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function Pencil({ color = colors.primary, size = 20 }: IconProps) {
  const width = size * 0.36;
  const stroke = Math.max(1.5, size * 0.1);
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Drawn upright with the tip at the bottom, then tilted so it points bottom-left. */}
      <View style={{ alignItems: "center", transform: [{ rotate: "45deg" }] }}>
        <View
          style={{
            width,
            height: size * 0.6,
            borderWidth: stroke,
            borderColor: color,
            borderTopLeftRadius: stroke,
            borderTopRightRadius: stroke,
          }}
        />
        <View
          style={{
            width: 0,
            height: 0,
            borderLeftWidth: width / 2,
            borderRightWidth: width / 2,
            borderTopWidth: size * 0.26,
            borderLeftColor: "transparent",
            borderRightColor: "transparent",
            borderTopColor: color,
          }}
        />
      </View>
    </View>
  );
}

export function CalendarIcon({ color = colors.muted, size = 22 }: IconProps) {
  const ring = {
    width: 2,
    height: size * 0.22,
    backgroundColor: color,
    borderRadius: 1,
  };
  return (
    <View style={{ width: size, height: size, justifyContent: "flex-end" }}>
      <View
        style={{
          height: size * 0.85,
          borderWidth: 2,
          borderColor: color,
          borderRadius: size * 0.2,
        }}
      >
        <View
          style={{ height: 2, backgroundColor: color, marginTop: size * 0.22 }}
        />
      </View>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: size * 0.25,
          right: size * 0.25,
          flexDirection: "row",
          justifyContent: "space-between",
        }}
      >
        <View style={ring} />
        <View style={ring} />
      </View>
    </View>
  );
}

export function ChevronRight({ color = colors.primary, size = 12 }: IconProps) {
  return (
    <View style={{ transform: [{ rotate: "180deg" }] }}>
      <ChevronLeft color={color} size={size} />
    </View>
  );
}

// "Moved to tomorrow": a line with an arrowhead, centered in a size x size box. Drawn
// with Views because the "→" character sits off-center in Android's font.
export function ArrowRight({ color = colors.gold, size = 12 }: IconProps) {
  const stroke = 2;
  const head = size * 0.5; // the arrowhead's square, turned 45°
  // Its right corner is the arrow's tip, at the box's right edge.
  const headCenter = size - head * Math.SQRT1_2 - stroke / 2;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: stroke / 2,
          top: (size - stroke) / 2,
          height: stroke,
          borderRadius: stroke / 2,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: headCenter - head / 2,
          top: (size - head) / 2,
          width: head,
          height: head,
          borderTopWidth: stroke,
          borderRightWidth: stroke,
          borderColor: color,
          transform: [{ rotate: "45deg" }],
        }}
      />
    </View>
  );
}

export function ListIcon({ color = colors.text }: IconProps) {
  return (
    <View style={{ gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
        >
          <View
            style={{
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: color,
            }}
          />
          <View
            style={{
              width: 14,
              height: 2,
              borderRadius: 1,
              backgroundColor: color,
            }}
          />
        </View>
      ))}
    </View>
  );
}

export function HomeIcon({ color = colors.primary }: IconProps) {
  return (
    <View style={{ width: 22, height: 22, alignItems: "center" }}>
      <View
        style={{
          width: 15,
          height: 15,
          borderLeftWidth: 2,
          borderTopWidth: 2,
          borderColor: color,
          transform: [{ rotate: "45deg" }],
          marginTop: 3,
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: 1,
          width: 14,
          height: 11,
          borderWidth: 2,
          borderTopWidth: 0,
          borderColor: color,
          alignItems: "center",
          justifyContent: "flex-end",
        }}
      >
        <View
          style={{
            width: 4,
            height: 6,
            borderWidth: 1.5,
            borderBottomWidth: 0,
            borderColor: color,
          }}
        />
      </View>
    </View>
  );
}

export function GearIcon({
  color = colors.text,
  background = colors.surface,
}: IconProps & { background?: string }) {
  return (
    <View
      style={{
        width: 22,
        height: 22,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {[0, 45, 90, 135].map((deg) => (
        <View
          key={deg}
          style={[
            StyleSheet.absoluteFill,
            {
              left: 8.5,
              right: 8.5,
              borderRadius: 1.5,
              backgroundColor: color,
              transform: [{ rotate: `${deg}deg` }],
            },
          ]}
        />
      ))}
      <View
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          borderWidth: 2,
          borderColor: color,
          backgroundColor: background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            borderWidth: 2,
            borderColor: color,
          }}
        />
      </View>
    </View>
  );
}

// A bin with a lid, for deleting.
export function Trash({ color = colors.muted, size = 18 }: IconProps) {
  const stroke = Math.max(1.5, size * 0.1);
  return (
    <View style={{ width: size, height: size, alignItems: "center" }}>
      <View
        style={{
          width: size * 0.3,
          height: size * 0.12,
          borderTopLeftRadius: stroke,
          borderTopRightRadius: stroke,
          borderWidth: stroke,
          borderBottomWidth: 0,
          borderColor: color,
        }}
      />
      <View
        style={{
          width: size * 0.84,
          height: stroke,
          borderRadius: stroke,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          marginTop: size * 0.06,
          width: size * 0.64,
          flex: 1,
          borderWidth: stroke,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: size * 0.12,
          borderBottomRightRadius: size * 0.12,
        }}
      />
    </View>
  );
}
