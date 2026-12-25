import { useState } from 'react';
import type { ScreenProps } from '../../app/routes';
import { Button } from '../../components/ui/Button';
import { ColorPicker, SWATCHES } from '../../components/ui/ColorPicker';
import { Chips, Field, Segmented, TextField } from '../../components/ui/Fields';
import { Card, ListRow, Screen } from '../../components/ui/Layout';
import { Text } from '../../components/ui/Text';
import { showToast } from '../../components/ui/Toast';
import type { CategoryKind } from '../../domain/models';
import { requiredError } from '../../domain/validation';
import { useConfirm } from '../../hooks/useConfirm';
import { isProtectedCategory } from '../../store/integrity';
import { useStore } from '../../store/useStore';

const CATEGORY_ICONS = ['food', 'basket', 'bag', 'car', 'play', 'bolt', 'home', 'heart', 'book', 'plane', 'trend', 'wallet', 'briefcase', 'phone', 'tag', 'dots'];
const KINDS = [
  { value: 'expense' as const, label: 'Expense' },
  { value: 'income' as const, label: 'Income' },
];

export function CategoriesScreen({ navigation }: ScreenProps<'Categories'>) {
  const categories = useStore(s => s.categories);
  const [kind, setKind] = useState<CategoryKind>('expense');
  return (
    <Screen back title="Categories" footer={<Button label="New category" icon="plus" onPress={() => navigation.navigate('CategoryForm')} />}>
      <Segmented options={KINDS} value={kind} onChange={setKind} />
      <Card>
        {categories
          .filter(c => c.kind === kind)
          .map(c => (
            <ListRow key={c.id} icon={c.icon} color={c.color} title={c.name} onPress={() => navigation.navigate('CategoryForm', { id: c.id })} />
          ))}
      </Card>
    </Screen>
  );
}

export function CategoryFormScreen({ navigation, route }: ScreenProps<'CategoryForm'>) {
  const { categories, saveCategory, deleteCategory } = useStore();
  const [confirm, dialog] = useConfirm();
  const existing = categories.find(c => c.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<CategoryKind>(existing?.kind ?? 'expense');
  const [icon, setIcon] = useState(existing?.icon ?? 'tag');
  const [color, setColor] = useState(existing?.color ?? SWATCHES[0]);
  const [submitted, setSubmitted] = useState(false);

  const duplicate = categories.some(c => c.id !== existing?.id && c.kind === kind && c.name.toLowerCase() === name.trim().toLowerCase());
  const error = requiredError(name, 'a name') ?? (duplicate ? 'A category with this name already exists.' : undefined);

  const save = () => {
    setSubmitted(true);
    if (error) {
      return;
    }
    saveCategory({ id: existing?.id, name: name.trim(), kind, icon, color });
    showToast('Category saved');
    navigation.goBack();
  };

  return (
    <Screen back title={existing ? 'Edit category' : 'New category'} footer={<Button label="Save category" onPress={save} />}>
      {existing ? null : <Segmented options={KINDS} value={kind} onChange={setKind} />}
      <TextField label="Name" value={name} onChangeText={setName} maxLength={30} error={submitted ? error : undefined} />
      <Field label="Icon">
        <Chips options={CATEGORY_ICONS.map(value => ({ value, label: value[0].toUpperCase() + value.slice(1), icon: value }))} value={icon} onChange={setIcon} />
      </Field>
      <ColorPicker value={color} onChange={setColor} />
      {existing && isProtectedCategory(existing.id) ? (
        <Text variant="caption" tone="textMuted">
          This category collects the records of deleted categories, so it cannot be removed.
        </Text>
      ) : existing ? (
        <Button
          label="Delete category"
          variant="danger"
          icon="trash"
          onPress={() =>
            confirm({
              title: `Delete ${existing.name}?`,
              message: 'Its transactions and schedules move to Other, and its budget is removed.',
              confirmLabel: 'Delete',
              onConfirm: () => {
                navigation.goBack();
                deleteCategory(existing.id);
                showToast('Category deleted');
              },
            })
          }
        />
      ) : null}
      {dialog}
    </Screen>
  );
}
