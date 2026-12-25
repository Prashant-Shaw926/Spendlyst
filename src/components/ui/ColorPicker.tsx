import { Pressable, StyleSheet, View } from 'react-native';
import { radius, space } from '../../theme/tokens';
import { Field } from './Fields';
import { Icon } from './Icon';

export const SWATCHES = ['#635BFF', '#4285E8', '#0E9AA7', '#16A36A', '#D99A1E', '#E9783B', '#E45D65', '#C451B8', '#64748B'];

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <Field label="Colour">
      <View style={styles.row}>
        {SWATCHES.map((color, i) => (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={`Colour ${i + 1}`}
            accessibilityState={{ selected: color === value }}
            onPress={() => onChange(color)}
            style={[styles.swatch, { backgroundColor: color }]}
          >
            {color === value ? <Icon name="check" size={18} color="#FFFFFF" /> : null}
          </Pressable>
        ))}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  swatch: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
