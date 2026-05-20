import { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');
const PARTICLE_COUNT = 30;

interface Particle {
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
  color: string;
  emoji: string;
}

const COLORS = ['#E040FB', '#C77DFF', '#FF6B6B', '#FFD43B', '#00F5FF', '#51CF66', '#FF9F1C'];
const EMOJIS = ['🍅', '⭐', '✨', '🎉', '💥', '🔥', '💎'];

interface Props {
  visible: boolean;
  title: string;
  subtitle: string;
  color: string;
  onDone: () => void;
}

export default function CelebrationOverlay({ visible, title, subtitle, color, onDone }: Props) {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const titleScale       = useRef(new Animated.Value(0)).current;
  const titleOpacity     = useRef(new Animated.Value(0)).current;

  const particles = useRef<Particle[]>(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      x:       new Animated.Value(width / 2),
      y:       new Animated.Value(height / 2),
      opacity: new Animated.Value(0),
      scale:   new Animated.Value(0),
      color:   COLORS[Math.floor(Math.random() * COLORS.length)],
      emoji:   EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
    }))
  ).current;

  useEffect(() => {
    if (!visible) return;

    // Reset
    particles.forEach((p) => {
      p.x.setValue(width / 2);
      p.y.setValue(height / 2);
      p.opacity.setValue(0);
      p.scale.setValue(0);
    });
    containerOpacity.setValue(1);
    titleScale.setValue(0);
    titleOpacity.setValue(0);

    // Title animation
    Animated.sequence([
      Animated.delay(100),
      Animated.parallel([
        Animated.spring(titleScale, { toValue: 1, useNativeDriver: true, tension: 50, friction: 5 }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
    ]).start();

    // Particles burst
    particles.forEach((p) => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 100 + Math.random() * 250;
      const targetX = width / 2 + Math.cos(angle) * distance;
      const targetY = height / 2 + Math.sin(angle) * distance;
      const duration = 600 + Math.random() * 600;

      Animated.parallel([
        Animated.timing(p.x,       { toValue: targetX,           duration, useNativeDriver: true }),
        Animated.timing(p.y,       { toValue: targetY,           duration, useNativeDriver: true }),
        Animated.timing(p.scale,   { toValue: 0.8 + Math.random(), duration: duration * 0.4, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(p.opacity, { toValue: 1, duration: 100,             useNativeDriver: true }),
          Animated.timing(p.opacity, { toValue: 0, duration: duration * 0.7,  useNativeDriver: true }),
        ]),
      ]).start();
    });

    // Auto dismiss
    const timer = setTimeout(() => {
      Animated.timing(containerOpacity, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => onDone());
    }, 2200);

    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity: containerOpacity }]}>
      {particles.map((p, i) => (
        <Animated.Text
          key={i}
          style={{
            position: 'absolute',
            fontSize: 20,
            opacity: p.opacity,
            transform: [
              { translateX: Animated.subtract(p.x, new Animated.Value(10)) },
              { translateY: Animated.subtract(p.y, new Animated.Value(10)) },
              { scale: p.scale },
            ],
          }}
        >
          {p.emoji}
        </Animated.Text>
      ))}

      <Animated.View style={[styles.card, { borderColor: color, transform: [{ scale: titleScale }], opacity: titleOpacity }]}>
        <Text style={styles.bigEmoji}>{title.split(' ')[0]}</Text>
        <Text style={[styles.titleText, { color }]}>{title.split(' ').slice(1).join(' ')}</Text>
        <Text style={styles.subtitleText}>{subtitle}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000CC',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  card: {
    backgroundColor: '#0F0F1A',
    borderRadius: 24,
    borderWidth: 2,
    paddingVertical: 32,
    paddingHorizontal: 48,
    alignItems: 'center',
    gap: 8,
  },
  bigEmoji:     { fontSize: 56 },
  titleText:    { fontSize: 28, fontWeight: '800', letterSpacing: 1 },
  subtitleText: { fontSize: 15, color: '#888', textAlign: 'center' },
});
