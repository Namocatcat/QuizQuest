import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle, Path } from 'react-native-svg';

const ICON = 150;
const BAR_W = 200;
const STARS = [
  { l: '12%', t: '14%', z: 10, a: 0 }, { l: '80%', t: '10%', z: 8, a: 1 },
  { l: '22%', t: '30%', z: 7, a: 1 }, { l: '88%', t: '34%', z: 12, a: 0 },
  { l: '8%', t: '68%', z: 9, a: 0 }, { l: '84%', t: '72%', z: 7, a: 1 },
  { l: '40%', t: '84%', z: 10, a: 1 },
];

// Your app icon (without the sparkle, which is animated separately)
function LogoIcon({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8A55FF" />
          <Stop offset="1" stopColor="#4B2BC2" />
        </LinearGradient>
      </Defs>
      <Rect width="512" height="512" rx="116" fill="url(#g)" />
      <Circle cx="256" cy="244" r="112" stroke="#FFD93B" strokeWidth="48" fill="none" />
      <Path d="M322 310L376 364" stroke="#FFD93B" strokeWidth="46" strokeLinecap="round" />
      <Path d="M204 246L242 284L308 204" stroke="#FFFFFF" strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function Sparkle({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M20 0L24 14L40 20L24 26L20 40L16 26L0 20L16 14Z" fill="#FFFFFF" />
    </Svg>
  );
}

// leaving = true fades the screen out, then calls onGone
export default function SplashScreen({ leaving, onGone }) {
  const pop = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
    Animated.timing(word, { toValue: 1, duration: 600, delay: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    Animated.timing(tag, { toValue: 1, duration: 600, delay: 850, useNativeDriver: true }).start();
    Animated.timing(bar, { toValue: 1, duration: 2400, delay: 200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
    const loops = [
      Animated.loop(Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])),
      Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true })),
      Animated.loop(Animated.timing(twinkle, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true })),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, []);

  useEffect(() => {
    if (!leaving) return;
    Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onGone && onGone());
  }, [leaving]);

  const iconScale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  const floatY = float.interpolate({ inputRange: [0, 1], outputRange: [-6, 6] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const sparkScale = twinkle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.25, 0.6] });
  const sparkRotate = twinkle.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });
  const wordY = word.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });
  const barX = bar.interpolate({ inputRange: [0, 1], outputRange: [-BAR_W, 0] });
  const starA = twinkle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, 1, 0.15] });
  const starB = twinkle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.15, 1] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade, zIndex: 50 }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#40208C" />
            <Stop offset="1" stopColor="#241259" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#bg)" />
      </Svg>

      {STARS.map((st, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: st.l, top: st.t, opacity: st.a ? starA : starB }}>
          <Sparkle size={st.z + 6} />
        </Animated.View>
      ))}

      <View style={styles.center}>
        <View style={{ width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[styles.glow, { opacity: pulseOpacity, transform: [{ scale: pulseScale }] }]} />
          <Animated.View style={{ opacity: pop, transform: [{ translateY: floatY }, { scale: iconScale }] }}>
            <LogoIcon size={ICON} />
            <Animated.View style={{ position: 'absolute', left: (404 / 512) * ICON - 15, top: (128 / 512) * ICON - 15, transform: [{ scale: sparkScale }, { rotate: sparkRotate }] }}>
              <Sparkle size={30} />
            </Animated.View>
          </Animated.View>
        </View>

        <Animated.View style={{ opacity: word, transform: [{ translateY: wordY }], marginTop: 36 }}>
          <Text style={styles.word} numberOfLines={1}>QUIZ<Text style={{ color: '#FFD93B' }}>QUEST</Text></Text>
        </Animated.View>
        <Animated.Text style={[styles.tag, { opacity: tag }]}>Study. Play. Level up.</Animated.Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { transform: [{ translateX: barX }] }]} />
        </View>
        <Text style={styles.loading}>Loading your quizzes…</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: ICON, height: ICON, borderRadius: ICON / 2, backgroundColor: '#FFD93B' },
  word: { fontSize: 44, fontWeight: '800', letterSpacing: 3, color: '#FFFFFF' },
  tag: { marginTop: 10, fontSize: 18, fontWeight: '500', letterSpacing: 2, color: '#DCD1FF' },
  bottom: { position: 'absolute', bottom: 70, left: 0, right: 0, alignItems: 'center' },
  track: { width: BAR_W, height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.18)' },
  fill: { width: BAR_W, height: 10, borderRadius: 5, backgroundColor: '#FFD93B' },
  loading: { marginTop: 12, fontSize: 16, color: '#DCD1FF' },
});