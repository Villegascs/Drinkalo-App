import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';
import { passwordRules } from '@/services/passwordRules';

export function PasswordChecklist({ value }: { value: string }) {
  const rules = passwordRules(value);
  const count = rules.filter((rule) => rule.met).length;
  return (
    <View
      style={{
        backgroundColor: '#F1F6FC',
        borderRadius: 16,
        padding: 14,
        gap: 6,
        marginTop: 8,
      }}
    >
      <Text
        accessibilityLiveRegion="polite"
        style={{ color: '#163759', fontSize: 14, fontWeight: '700' }}
      >
        {count === rules.length ? 'Contraseña lista' : 'Requisitos de la contraseña'} ·{' '}
        {count}/{rules.length}
      </Text>
      {rules.map(({ label, met }) => {
        const color = met ? '#006947' : '#435978';
        return (
          <View
            key={label}
            accessible
            accessibilityLabel={(met ? 'Cumplido. ' : 'Pendiente. ') + label}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <Ionicons
              name={met ? 'checkmark-circle' : 'ellipse-outline'}
              size={17}
              color={color}
            />
            <Text style={{ color, fontSize: 13, flex: 1 }}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}
