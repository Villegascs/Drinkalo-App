import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  Platform,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export const ReducedMotion = createContext(true);

export function useMotionPreference() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => {
        pending = false;
        setReduced(value);
      }
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (pending) setReduced(value);
      })
      .catch(() => {});
    return () => {
      pending = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

const AnimatedButton = Animated.createAnimatedComponent(Pressable);
type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  ref?: React.Ref<React.ComponentRef<typeof Pressable>>;
};

export function MotionButton({
  style,
  onPressIn,
  onPressOut,
  ...props
}: Props) {
  const reduced = useContext(ReducedMotion);
  const [scale] = useState(() => new Animated.Value(1));
  return (
    <AnimatedButton
      {...props}
      style={[style, !reduced && { transform: [{ scale }] }]}
      onPressIn={(event) => {
        if (!reduced)
          Animated.timing(scale, {
            toValue: 0.965,
            duration: 85,
            easing: Easing.out(Easing.quad),
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduced)
          Animated.spring(scale, {
            toValue: 1,
            stiffness: 360,
            damping: 26,
            mass: 0.7,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
        onPressOut?.(event);
      }}
    />
  );
}

export function useScreenTransition(screen: string) {
  const reduced = useContext(ReducedMotion);
  const [progress] = useState(() => new Animated.Value(1));
  useLayoutEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 185,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [screen, reduced, progress]);

  return {
    opacity: progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0.65, 1],
    }),
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [6, 0],
        }),
      },
    ],
  };
}
