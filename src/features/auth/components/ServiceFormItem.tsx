import { Button } from 'react-native-paper';
import { Field } from '../../../components/Field';
import { PhotoPicker } from '../../../components/PhotoPicker';
import { ChoiceGroup } from './ChoiceGroup';
import { SectionCard } from './SectionCard';

export interface ServiceFormValue {
  name: string;
  price: string;
  duration: string;
  modes: ('onsite' | 'home')[];
  photoUri?: string;
}

interface Props {
  value: ServiceFormValue;
  onChange: (value: ServiceFormValue) => void;
  onRemove: () => void;
}

const MODE_OPTIONS: { value: 'onsite' | 'home'; label: string }[] = [
  { value: 'onsite', label: 'On-site' },
  { value: 'home', label: 'Home Service' },
];

export function ServiceFormItem({ value, onChange, onRemove }: Props) {
  return (
    <SectionCard title="Layanan" subtitle="Isi satu layanan. Tambah layanan lain bila diperlukan.">
      <Field label="Nama Layanan" value={value.name} onChangeText={(name) => onChange({ ...value, name })} />
      <Field
        label="Harga"
        value={value.price}
        onChangeText={(price) => onChange({ ...value, price })}
        keyboardType="numeric"
      />
      <Field
        label="Durasi (menit)"
        value={value.duration}
        onChangeText={(duration) => onChange({ ...value, duration })}
        keyboardType="numeric"
      />
      <PhotoPicker
        label="Foto Layanan"
        value={value.photoUri}
        onChange={(photoUri) => onChange({ ...value, photoUri })}
      />
      <ChoiceGroup
        label="Jenis Layanan"
        options={MODE_OPTIONS}
        values={value.modes}
        onChange={(modes) => onChange({ ...value, modes })}
        multiple
      />
      <Button onPress={onRemove}>Hapus Layanan</Button>
    </SectionCard>
  );
}
